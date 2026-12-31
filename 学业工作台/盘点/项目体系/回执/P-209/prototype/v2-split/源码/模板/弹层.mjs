export function renderDialog({ js }) {
  return `<div class="p2-modal" id="p2-modal" hidden>
  <div class="p2-modal-backdrop" data-talk-close="1"></div>
  <div class="p2-modal-dialog" role="dialog" aria-modal="true" aria-labelledby="p2-talk-title">
    <header class="p2-modal-head">
      <div><div class="p2-moda-tags"><span id="p2-talk-subject" class="p2-msubject"></span><span id="p2-talk-level" class="p2-lvbadge p2-lvbadge--must"></span><span id="p2-talk-source" class="p2-ebadge"></span></div><h3 id="p2-talk-title"></h3></div>
      <div class="p2-moda-tools"><span id="p2-talk-progress" class="p2-talkprog"></span><button type="button" class="p2-xbtn" id="p2-talk-close" aria-label="关闭">×</button></div>
    </header>
    <p class="p2-tlv" id="p2-talk-levelhint"></p>
    <div class="p2-talklink" id="p2-talk-link"></div>
    <div class="p2-modal-tabs"><button type="button" data-talk-tab="teach" class="is-on">老师讲</button><button type="button" data-talk-tab="quiz">我先讲 · 自测</button></div>
    <div class="p2-reviewbanner" id="p2-review-banner" role="status" hidden></div>
    <div class="p2-talkpane" id="p2-talk-teach">
      <div class="p2-talkscript" id="p2-talk-script"></div>
      <div class="p2-moda-actions"><button type="button" id="p2-talk-read">朗读讲稿</button><button type="button" id="p2-talk-stop">停止朗读</button><button type="button" id="p2-talk-copy">复制讲稿</button><button type="button" class="p2-btn--primary" id="p2-talk-toquiz">我懂了，开始自测</button><span id="p2-talk-msg" class="p2-talkmsg" role="status"></span></div>
    </div>
    <div class="p2-talkpane" id="p2-talk-quiz" hidden>
      <div class="p2-quizcard" id="p2-talk-quizcard">
        <p class="p2-quizhint">合上讲稿，先自己开口讲 30 秒，再对答案。</p>
        <p class="p2-quizname" id="p2-quiz-name"></p>
        <p class="p2-quizgoal" id="p2-quiz-goal"></p>
        <ol class="p2-quizprompts" id="p2-quiz-prompts"><li>本质抓什么？用一句话说清。</li><li>题面出现什么信号，要想到它？</li><li>破题分几步？最容易丢分的是哪几步？</li></ol>
        <button type="button" class="p2-btn--primary" id="p2-talk-reveal">看老师讲透</button>
      </div>
      <div id="p2-talk-answer" hidden>
        <div class="p2-rubric" id="p2-rubric">
          <div class="p2-rubric-head"><b>本层达标线</b><span id="p2-rubric-title"></span><em id="p2-rubric-score">0 / 3</em></div>
          <div class="p2-rubric-items" id="p2-rubric-items"></div>
          <p class="p2-rubric-last" id="p2-rubric-last" hidden></p>
          <p class="p2-rubric-tip" id="p2-rubric-tip">三条都勾上，「我讲清楚了」才可点；只勾到一部分就先点「还卡住，再看一遍」；全勾后讲得磕绊可选「讲得磕绊，明天再练」。</p>
        </div>
        <div class="p2-talkscript" id="p2-talk-script2"></div>
        <div class="p2-markrow"><span>这一条你讲出来了吗？</span><button type="button" class="p2-btn--primary" id="p2-mark-ok">我讲清楚了</button><button type="button" id="p2-mark-hard" class="p2-markhard">讲得磕绊，明天再练</button><button type="button" id="p2-mark-stuck">还卡住，再看一遍</button><button type="button" class="p2-btn--ghost" id="p2-talk-next">下一条 →</button></div>
      </div>
    </div>
  </div>
</div>
<script>${js}</script>
</body>
</html>
`;
}
