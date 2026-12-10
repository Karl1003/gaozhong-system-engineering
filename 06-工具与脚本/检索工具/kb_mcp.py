# -*- coding: utf-8 -*-
"""把本地知识库挂成 MCP server（stdio，JSON-RPC 2.0，零依赖）。

配置示例（Claude Desktop / 任意支持 MCP 的客户端）：
{
  "mcpServers": {
    "local-kb": {
      "command": "D:\\\\Tools\\\\Python312\\\\python.exe",
      "args": ["E:\\\\高中系统工程\\\\产出物\\\\AI检索层\\\\kb_mcp.py"]
    }
  }
}

暴露的工具：
  kb_search(query, scope, subject, limit)  全文检索（四书 + 125 本）
  kb_method(id)                            读一张方法卡（math-01 / 公式法）
  kb_page(book, page)                     读四书某一页原文（book: math|english|chemistry|physics）
  kb_chunk(id)                            读 125 本某个切片
  kb_books()                              书目
  kb_stats()                              规模统计
"""
import json, os, sys, traceback

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kb  # noqa: E402

PROTO = "2024-11-05"

TOOLS = [
    dict(name="kb_search", description="全文检索本地知识库（四本《高中思想方法导引》的方法/例题/页 + 125 本全集选集的段落）。支持 2 字中文词。",
         inputSchema=dict(type="object", properties=dict(
             query=dict(type="string", description="检索词，如 数形结合 / 异化劳动 / 家庭"),
             scope=dict(type="string", enum=["all", "siyi", "ebooks"], description="检索范围，默认 all"),
             subject=dict(type="string", enum=["数学", "英语", "化学", "物理"], description="仅四书可用，限定科目"),
             limit=dict(type="integer", description="返回条数，默认 6")),
             required=["query"])),
    dict(name="kb_method", description="按 id 或方法名读取一张完整的《思想方法导引》方法卡（含方法讲解与全部例题的思路/解答/点评/反思）。",
         inputSchema=dict(type="object", properties=dict(
             id=dict(type="string", description="方法 id（math-01）或方法名（公式法）")), required=["id"])),
    dict(name="kb_page", description="读取四书中某一页的原文（清理后页码），附带原 PDF 页码，便于对照原页图。",
         inputSchema=dict(type="object", properties=dict(
             book=dict(type="string", enum=["math", "english", "chemistry", "physics"]),
             page=dict(type="integer", description="清理后连续页码")), required=["book", "page"])),
    dict(name="kb_chunk", description="按切片 id 读取 125 本全集选集的一段原文（含书名、章节、原书页码）。",
         inputSchema=dict(type="object", properties=dict(
             id=dict(type="string", description="切片 id，如 linin-01-00012")), required=["id"])),
    dict(name="kb_books", description="列出两个库里的全部书目与规模。",
         inputSchema=dict(type="object", properties={})),
    dict(name="kb_stats", description="返回两个库的方法数、例题数、页数、切片数、字数。",
         inputSchema=dict(type="object", properties={})),
]


def call_tool(name, args):
    if name == "kb_search":
        q = (args.get("query") or "").strip()
        if not q:
            return {"error": "query 不能为空"}
        scope = args.get("scope") or "all"
        limit = int(args.get("limit") or 6)
        res = []
        if scope in ("all", "siyi"):
            res += kb.siyi_search(q, args.get("subject"), limit)
        if scope in ("all", "ebooks"):
            res += kb.ebooks_search(q, limit)
        res = res[:limit]
        return {"query": q, "count": len(res), "results": res}

    if name == "kb_method":
        mid = (args.get("id") or "").strip()
        con = kb.conn(kb.SIYI_DB)
        r = con.execute("SELECT id,subject,name,star,family,module,pages,guide,explanation FROM methods "
                        "WHERE id=? OR name=?", (mid, mid)).fetchone()
        if not r:
            con.close()
            return {"error": f"没有这个方法：{mid}"}
        exs = con.execute("SELECT ex_no,stem,sili,jieda,jiexi,dianping,fansi FROM examples "
                          "WHERE mid=? ORDER BY ex_no", (r[0],)).fetchall()
        con.close()
        return dict(id=r[0], subject=r[1], name=r[2], star=bool(r[3]), family=r[4], module=r[5],
                    pages=r[6], guide=r[7], explanation=r[8],
                    examples=[dict(no=e[0], stem=e[1], sili=e[2], jieda=e[3], jiexi=e[4],
                                   dianping=e[5], fansi=e[6]) for e in exs])

    if name == "kb_page":
        book = args.get("book")
        page = int(args.get("page"))
        con = kb.conn(kb.SIYI_DB)
        r = con.execute("SELECT page,page_pdf,text FROM pages WHERE book=? AND page=?", (book, page)).fetchone()
        con.close()
        if not r:
            return {"error": f"没有这一页：{book} p{page}"}
        return dict(book=book, page=r[0], page_pdf=r[1], text=r[2])

    if name == "kb_chunk":
        cid = (args.get("id") or "").strip()
        con = kb.conn(kb.CORPUS_DB)
        r = con.execute("SELECT id,book,title,chapter,p0,p1,text FROM chunks WHERE id=?", (cid,)).fetchone()
        con.close()
        if not r:
            return {"error": f"没有这个切片：{cid}"}
        return dict(id=r[0], book=r[1], title=r[2], chapter=r[3], p0=r[4], p1=r[5], text=r[6])

    if name == "kb_books":
        out = []
        con = kb.conn(kb.SIYI_DB)
        for r in con.execute("SELECT key,title,pages,methods,examples FROM books"):
            out.append(dict(scope="siyi", key=r[0], title=r[1], pages=r[2], methods=r[3], examples=r[4]))
        con.close()
        con = kb.conn(kb.CORPUS_DB)
        for r in con.execute("SELECT key,title,pages,chunks FROM books ORDER BY key"):
            out.append(dict(scope="ebooks", key=r[0], title=r[1], pages=r[2], chunks=r[3]))
        con.close()
        return {"books": out}

    if name == "kb_stats":
        out = {}
        con = kb.conn(kb.SIYI_DB)
        out["siyi"] = dict(methods=con.execute("SELECT COUNT(*) FROM methods").fetchone()[0],
                           examples=con.execute("SELECT COUNT(*) FROM examples").fetchone()[0],
                           pages=con.execute("SELECT COUNT(*) FROM pages").fetchone()[0])
        con.close()
        con = kb.conn(kb.CORPUS_DB)
        out["ebooks"] = dict(books=con.execute("SELECT COUNT(*) FROM books").fetchone()[0],
                             chunks=con.execute("SELECT COUNT(*) FROM chunks").fetchone()[0])
        con.close()
        out["corpus_bi"] = os.path.exists(kb.CORPUS_BI)
        return out

    return {"error": f"未知工具：{name}"}


def send(obj):
    sys.stdout.write(json.dumps(obj, ensure_ascii=False) + "\n")
    sys.stdout.flush()


def reply(id_, result):
    send({"jsonrpc": "2.0", "id": id_, "result": result})


def error(id_, code, msg):
    send({"jsonrpc": "2.0", "id": id_, "error": {"code": code, "message": msg}})


def main():
    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        try:
            req = json.loads(line)
        except Exception:
            continue
        method = req.get("method")
        id_ = req.get("id")
        params = req.get("params") or {}
        if method == "initialize":
            reply(id_, dict(protocolVersion=PROTO,
                            capabilities=dict(tools=dict(listChanged=False)),
                            serverInfo=dict(name="local-kb", version="1.0")))
        elif method in ("notifications/initialized", "initialized"):
            continue
        elif method == "ping":
            reply(id_, {})
        elif method == "tools/list":
            reply(id_, dict(tools=TOOLS))
        elif method == "tools/call":
            name = params.get("name")
            args = params.get("arguments") or {}
            try:
                data = call_tool(name, args)
                reply(id_, dict(content=[dict(type="text", text=json.dumps(data, ensure_ascii=False, indent=1))],
                                isError=bool(isinstance(data, dict) and data.get("error"))))
            except Exception as e:
                traceback.print_exc(file=sys.stderr)
                reply(id_, dict(content=[dict(type="text", text=f"检索出错：{e}")], isError=True))
        elif id_ is not None:
            error(id_, -32601, f"method not found: {method}")


if __name__ == "__main__":
    main()
