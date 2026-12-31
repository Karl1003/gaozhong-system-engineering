export function renderBackupEvents() {
  return `  var backupExportEl=document.getElementById('p2-backup-export');
  if(backupExportEl) backupExportEl.addEventListener('click',function(){
    var txt; try{txt=JSON.stringify(buildBackup(),null,2);}catch(e){setBackupMsg('生成备份失败：'+e.message,'err'); return;}
    var ta=document.getElementById('p2-backup-text'); if(ta) ta.value=txt;
    try{
      var blob=new Blob([txt],{type:'application/json'});
      var url=URL.createObjectURL(blob);
      var a=document.createElement('a'); a.href=url; a.download='p209-backup-'+todayKey().replace(/-/g,'')+'.json';
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(function(){try{URL.revokeObjectURL(url);}catch(e){}},1000);
      setBackupMsg('已生成备份（'+txt.length+' 字符），下载已触发；也可复制下方文本保存。','ok');
    }catch(e){setBackupMsg('已填入下方文本框（浏览器未允许自动下载），请复制保存。','ok');}
  });
  var backupImportEl=document.getElementById('p2-backup-import');
  if(backupImportEl) backupImportEl.addEventListener('click',function(){
    var ta=document.getElementById('p2-backup-text'); var raw=(ta&&ta.value||'').trim();
    if(!raw){setBackupMsg('先把备份 JSON 粘贴到文本框，或点「选备份文件」载入。','err'); return;}
    try{
      var res=applyBackup(JSON.parse(raw));
      setBackupMsg('已导入合并：自测记录 '+res.marks+' 条 · 卡点 '+res.gaps+' 条 · 连讲会话 '+res.sessions+' 个 · 今日流水 '+res.log+' 条'+(res.view?' · 筛选记忆 已恢复':'')+'。','ok');
    }catch(e){setBackupMsg('导入失败：不是有效的 P-209 备份 JSON（'+e.message+'）。','err');}
  });
  var backupFileEl=document.getElementById('p2-backup-file');
  if(backupFileEl) backupFileEl.addEventListener('change',function(){
    var f=this.files&&this.files[0]; if(!f) return;
    var ta=document.getElementById('p2-backup-text');
    try{
      var rd=new FileReader();
      rd.onload=function(){
        var text=String(rd.result||''); if(ta) ta.value=text;
        try{var res=applyBackup(JSON.parse(text.trim())); setBackupMsg('已载入「'+f.name+'」并导入合并：自测记录 '+res.marks+' 条 · 卡点 '+res.gaps+' 条 · 连讲会话 '+res.sessions+' 个 · 今日流水 '+res.log+' 条'+(res.view?' · 筛选记忆 已恢复':'')+'。','ok');}
        catch(e){setBackupMsg('文件已载入文本框，但不是有效的备份 JSON（'+e.message+'）。','err');}
      };
      rd.onerror=function(){setBackupMsg('读取文件失败，请改用粘贴备份 JSON 的方式。','err');};
      rd.readAsText(f,'utf-8');
    }catch(e){setBackupMsg('当前浏览器不支持文件读取，请改用粘贴备份 JSON 的方式。','err');}
  });
`;
}
