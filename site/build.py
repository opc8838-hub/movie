"""生成全站静态页面：首页、作品页、手册、jd-lasvegas 说明页。
改文字：site/works.py；改样式：site/style.css；改手册：handbook/*.md。
用法：python -X utf8 site/build.py
原有的 hely-glass/ 和 jd-lasvegas/guide/ 不经过这个脚本。"""
import html, os, re, shutil, sys
import markdown
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
from works import WORKS as ALL_WORKS, METHODS, SITES
WORKS = [w for w in ALL_WORKS if not w.get('draft')]

BASE = 'https://opc8838-hub.github.io/movie/'
GH = 'https://github.com/opc8838-hub/movie/blob/main/'
LINES = ['品牌片', '代码动效', '实拍剪辑', 'AI 短片', '设计']
E = html.escape


def write(path, text):
    if path in ('index.html', 'work/night-walk.html', 'night-walk/index.html'):
        text = re.sub(r'(media/night-walk(?:\.prev)?\.(?:jpg|mp4))(?=")', r'\1?v=ceramic', text)
    p = os.path.join(ROOT, path)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'w', encoding='utf-8', newline='\n') as f:
        f.write(text)


def fmt_dur(d):
    if d is None:
        return ''
    s = int(d)
    return f'{s // 60}:{s % 60:02d}'


def is_ext(u):
    return u.startswith(('http://', 'https://'))


def rel(pre, u):
    return u if is_ext(u) else pre + u


def page(title, desc, pre, body, active='', og=None, scripts='', lang='zh-CN', head=''):
    english = lang == 'en'
    labels = {'作品': 'Works', '手册': 'Handbook', '方法': 'Methods', '专辑展示': 'Albums'} if english else {}
    full = f'{title} · B2W Studio' if title else 'B2W Studio · Back 2 Work'
    img = og or 'assets/og.jpg'
    nav = ''.join(
        f'<a href="{pre}{h}"{" aria-current=\"page\"" if active == k else ""}>{labels.get(k, k)}</a>'
        for k, h in [('作品', 'index.html#works'), ('手册', 'handbook/index.html'), ('方法', 'index.html#methods'), ('专辑展示', 'albums/')])
    return f'''<!doctype html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{E(full)}</title>
<meta name="description" content="{E(desc)}">
<meta name="theme-color" content="#000000">
<meta property="og:title" content="{E(full)}">
<meta property="og:description" content="{E(desc)}">
<meta property="og:image" content="{BASE}{img}">
<link rel="icon" href="{pre}assets/favicon.png">
<link rel="stylesheet" href="{pre}assets/style.css?v=20261205-albums">
{head}</head>
<body>
<a class="skip" href="#main">{'Skip to content' if english else '跳到正文'}</a>
<header class="bar">
  <a class="home" href="{pre}index.html" aria-label="{'B2W Studio home' if english else 'B2W Studio 首页'}"><img src="{pre}assets/mark-white.png" alt="" width="28" height="26"><span>STUDIO</span></a>
  <nav aria-label="{'Main navigation' if english else '主导航'}">{nav}</nav>
</header>
<main id="main">
{body}
</main>
{footer(pre, english)}
{scripts}
</body>
</html>
'''


def footer(pre, english=False):
    credit = (
        'Some of these films are studies based on other work, with references and credits on each project page. Rights remain with their respective owners. For corrections or removal, please '
        if english else
        '部分作品是学习和练习，参考了别人的结构和节奏，个别还用了原片音乐。每支片都在作品页写明，相关权利归原作者。如需修改或移除，请'
    )
    contact = 'contact us on GitHub' if english else '在 GitHub 联系我们'
    period = '.' if english else '。'
    fields = 'Design · Film · Motion' if english else '设计 · 视频 · 动效'
    return f'''<div class="foot-logo" id="footLogo"><video muted playsinline preload="auto" src="{pre}assets/logo-write-light.mp4" aria-hidden="true"></video><img src="{pre}assets/logo-black.png" alt="Back 2 Work Studio" width="1244" height="280"></div>
<footer class="colophon">
  <p>{credit}<a href="https://github.com/opc8838-hub/movie/issues">{contact}</a>{period}</p>
  <p class="r">B2W Studio · 2026<br>{fields}</p>
</footer>
<script>
(function(){{var w=document.getElementById('footLogo');if(!w)return;var v=w.querySelector('video');
if(matchMedia('(prefers-reduced-motion: reduce)').matches||!('IntersectionObserver' in window)){{w.classList.add('static');return;}}
new IntersectionObserver(function(es,o){{es.forEach(function(e){{if(e.isIntersecting){{o.disconnect();var p=v.play();if(p)p.catch(function(){{w.classList.add('static');}});}}}});}},{{threshold:.5}}).observe(v);}})();
</script>'''


def card(w, i):
    d = fmt_dur(w['dur']) or w['ver']
    return f'''<a class="card" href="work/{w['slug']}.html" data-line="{E(w['line'])}" data-prev="media/{w['slug']}.prev.mp4">
  <span class="lb" data-num="{i:02d}" aria-hidden="true"></span>
  <span class="media" style="aspect-ratio:{w['w']}/{w['h']}"><img src="media/{w['slug']}.jpg" alt="{E(w['title'])}封面" loading="lazy" width="{w['w']}" height="{w['h']}"></span>
  <h3>{E(w['title'])}</h3>
  <p class="meta"><span>{E(w['line'])}</span><span>{d}</span><span>{w['date']}</span><span class="tag">{E(w['tag'])}</span></p>
</a>'''


def rows(items, pre=''):
    out = ['<ul class="rows">']
    for t, s, u in items:
        tgt = ' target="_blank" rel="noopener"' if is_ext(u) else ''
        arrow = '↗' if is_ext(u) else '→'
        out.append(f'<li><a href="{rel(pre, u)}"{tgt}><b>{E(t)}</b><span>{E(s)}</span><i aria-hidden="true">{arrow}</i></a></li>')
    out.append('</ul>')
    return '\n'.join(out)


CHAPTERS = [('README', 'index', '手册首页'), ('01-workflow', '01-workflow', '01 工作流'), ('02-principles', '02-principles', '02 审美原则'),
            ('03-shot-decisions', '03-shot-decisions', '03 镜头怎么选'), ('04-templates', '04-templates', '04 模板'),
            ('05-tech', '05-tech', '05 技术规范'), ('06-delivery', '06-delivery', '06 交片与复盘'),
            ('07-ip-remake', '07-ip-remake', '07 用自己的 IP 复刻一支参考片'),
            ('08-music', '08-music', '08 音乐制作与混音')]


def home():
    n = len(WORKS)
    filt = '<button type="button" aria-pressed="true" data-f="">全部</button>' + ''.join(
        f'<button type="button" aria-pressed="false" data-f="{E(l)}">{E(l)}</button>' for l in LINES)
    cards = '\n'.join(card(w, i + 1) for i, w in enumerate(WORKS))
    chap = [(t, {'手册首页': '一分钟读完'}.get(t, ''), f'handbook/{h}.html') for _, h, t in CHAPTERS]
    subs = {'01 工作流': '从开工到归档，人只在三处拍板', '02 审美原则': '什么算好，交片前问自己什么', '03 镜头怎么选': '实拍、代码还是 AI',
            '04 模板': '开工单、审核、修改单，直接复制', '05 技术规范': '颜色、量参考片、踩点、去 AI 味', '06 交片与复盘': '自查清单和复盘模板',
            '07 用自己的 IP 复刻一支参考片': '人物参考包、关键帧、代码组装和逐镜报价',
            '08 音乐制作与混音': '从弦音、打击乐到爆音排查和交片试听'}
    chap = [(t, subs.get(t, s), u) for t, s, u in chap]
    now = ''.join(
        f'<li><a href="work/{w["slug"]}.html"><b>{i + 1:02d}</b><span>{E(w["title"])}</span><i>{fmt_dur(w["dur"]) or E(w["ver"])}</i></a></li>'
        for i, w in enumerate(WORKS[:4]))
    body = f'''<section class="theater" id="hero" aria-label="Back 2 Work Studio">
  <h1 class="sr">B2W Studio · Back 2 Work</h1>
  <span class="lb on" data-mark aria-hidden="true"></span>
  <div class="intro"><p class="hl">{n} 部作品，正在上映</p><p>设计 · 视频 · 动效。人定故事和审美，模型把它做出来。</p></div>
  <div class="now"><p class="hd">NOW SHOWING · 正在上映</p><ul>{now}</ul><a class="all" href="#works">看全部作品 ↓</a></div>
</section>
<section class="sec dark" id="works">
  <div class="works-head"><h2 class="big">作品<sup>{n}</sup></h2><div class="filter" role="group" aria-label="按类型筛选">{filt}</div></div>
  <div class="grid" id="grid">
{cards}
  </div>
</section>
<section class="sec dark" id="how">
  <div class="how-grid">
    <div><p class="lead">错误越早发现越省钱。文字里能发现的错，不留到图上；图上能发现的错，不留到视频上。</p>
    <p>我们把每一版被否的原因都记下来，写成了一本手册：怎么开工，人在哪里拍板，哪个镜头该用实拍、代码还是 AI，交片前查什么。全部公开。</p></div>
    <div><p class="sub">工作室手册</p>{rows(chap)}</div>
  </div>
</section>
<section class="sec" id="methods">
  <div class="two">
    <div><p class="sub">方法</p>{rows(METHODS[1:])}</div>
    <div><p class="sub">网站与设计</p>{rows(SITES)}</div>
  </div>
</section>'''
    js = '''<script>
(function(){
var bs=document.querySelectorAll('.filter button'),cs=document.querySelectorAll('.card');
bs.forEach(function(b){b.addEventListener('click',function(){bs.forEach(function(x){x.setAttribute('aria-pressed',x===b);});var f=b.dataset.f;cs.forEach(function(c){c.hidden=!!f&&c.dataset.line!==f;});});});
if(matchMedia('(hover: hover)').matches&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
cs.forEach(function(c){var pv;c.addEventListener('mouseenter',function(){if(!pv){pv=document.createElement('video');pv.muted=true;pv.loop=true;pv.playsInline=true;pv.preload='auto';pv.src=c.dataset.prev;pv.setAttribute('aria-hidden','true');pv.addEventListener('playing',function(){c.classList.add('playing');});c.querySelector('.media').appendChild(pv);}var r=pv.play();if(r)r.catch(function(){});});
c.addEventListener('mouseleave',function(){if(pv){pv.pause();c.classList.remove('playing');}});});}
})();
</script>
<script src="assets/theater.js"></script>'''
    write('index.html', page('', f'B2W Studio（Back 2 Work）：设计、视频、动效。{n} 项作品和全部公开的工作方法。', '', body,
                             scripts=js, head='  <script defer src="/movie/pulse.js"></script>\n'))


def work_pages():
    for w in ALL_WORKS:
        if w.get('draft'):
            stale = os.path.join(ROOT, 'work', w['slug'] + '.html')
            if os.path.exists(stale):
                os.remove(stale)
    for i, w in enumerate(WORKS):
        pre = '../'
        marquee = f'<div class="marquee-top"><span class="lb on" data-num="{i + 1:02d}" aria-hidden="true"></span></div>'
        if w.get('parts'):
            figs = ''.join(
                f'<figure><video controls playsinline preload="none" poster="{pre}media/{p[0]}.jpg" src="{pre}media/{p[0]}.mp4" width="{p[2]}" height="{p[3]}"></video><figcaption>{E(p[1])} · {fmt_dur(p[4])}</figcaption></figure>'
                for p in w['parts'])
            top = f'<section class="parts" aria-label="全部片段">{figs}</section>'
        else:
            warning = f'<p style="color:var(--mute-on-black);font-size:14px">{E(w["warning"])}</p>' if w.get('warning') else ''
            top = f'<section class="screen">{warning}<video controls playsinline preload="metadata" poster="{pre}media/{w["slug"]}.jpg" src="{pre}media/{w["slug"]}.mp4" width="{w["w"]}" height="{w["h"]}" style="--ar:{w["w"]}/{w["h"]};--arn:{w["w"] / w["h"]:.4f}"></video></section>'
        size = '7 段视频' if w.get('parts') else f'{fmt_dur(w["dur"])} · {w["w"]}×{w["h"]}'
        facts = [('类型', w['line']), ('性质', w['tag']), ('时间', w['date']), ('版本', w['ver']), ('规格', size)]
        fx = ''.join(f'<dt>{E(k)}</dt><dd>{E(v)}</dd>' for k, v in facts)
        how = ''
        if w['how']:
            how = '<section><h2>怎么做的</h2><ul>' + ''.join(f'<li>{E(x)}</li>' for x in w['how']) + '</ul></section>'
        learned = f'<section><h2>学到了什么</h2><p>{E(w["learned"])}</p></section>' if w['learned'] else ''
        note = E(w['note'])
        if w.get('note_link'):
            label, url = w['note_link']
            note += f' <a href="{E(url)}" target="_blank" rel="noopener">{E(label)} ↗</a>'
        links = ''
        if w['links']:
            ls = ''.join(f'<a href="{rel(pre, u)}"{" target=\"_blank\" rel=\"noopener\"" if is_ext(u) else ""}>{E(t)}{" ↗" if is_ext(u) else " →"}</a>' for t, u in w['links'])
            links = f'<p class="more">{ls}</p>'
        prv = WORKS[i - 1]
        nxt = WORKS[(i + 1) % len(WORKS)]
        info_first = bool(w.get('parts'))
        body = f'''{marquee}
{"" if info_first else top}
<section class="info{" first" if info_first else ""}">
  <div><h1>{E(w['title'])}</h1><p class="en">{E(w['en'])}</p><dl class="facts">{fx}</dl></div>
  <div class="body">
    <p class="summary">{E(w['summary'])}</p>
    {how}
    {learned}
    <section class="note"><h2>注明</h2><p>{note}</p></section>
    {links}
  </div>
</section>
{top if info_first else ""}
<nav class="pager" aria-label="上一个和下一个作品"><a href="{prv['slug']}.html"><small>← 上一个</small>{E(prv['title'])}</a><a href="{nxt['slug']}.html"><small>下一个 →</small>{E(nxt['title'])}</a></nav>'''
        write(f'work/{w["slug"]}.html', page(w['title'], w['summary'], pre, body, active='作品', og=f'media/{w["slug"]}.jpg', scripts=f'<script src="{pre}assets/theater.js"></script>'))


def slugify(value, sep):
    t = value.strip().lower()
    t = re.sub(r'[^\w一-鿿\- ]', '', t)
    return t.replace(' ', '-')


def md_html(text, link_fn):
    h = markdown.markdown(text, extensions=['tables', 'fenced_code', 'sane_lists', 'toc'],
                          extension_configs={'toc': {'slugify': slugify}})
    h = h.replace('<table>', '<div class="tb"><table>').replace('</table>', '</table></div>')
    h = re.sub(r'<li>\[ \]\s*', '<li class="task">', h)
    return re.sub(r'href="([^"]+)"', lambda m: 'href="%s"' % link_fn(html.unescape(m[1])), h)


def handbook_link(u):
    if is_ext(u) or u.startswith('#'):
        return u
    p, _, a = u.partition('#')
    a = '#' + a if a else ''
    if p == '../README.md':
        return '../jd-lasvegas/guide/' + a
    if p == '../hely-glass/README.md':
        return '../hely-glass/' + a
    if p == 'README.md':
        return 'index.html' + a
    if p.endswith('.md'):
        return p[:-3] + '.html' + a
    return u


def handbook():
    for src, out, label in CHAPTERS:
        text = open(os.path.join(ROOT, 'handbook', src + '.md'), encoding='utf-8').read()
        title = re.match(r'#\s+(.*)', text).group(1)
        toc = '<nav class="toc" aria-label="手册目录"><ol>' + ''.join(
            f'<li><a href="{h}.html"{" aria-current=\"page\"" if h == out else ""}>{E(t)}</a></li>' for _, h, t in CHAPTERS) + '</ol></nav>'
        body = f'<div class="doc-wrap">{toc}<article class="doc">{md_html(text, handbook_link)}</article></div>'
        write(f'handbook/{out}.html', page(title, 'B2W Studio 工作室手册：' + title, '../', body, active='手册'))


def jd_page():
    text = open(os.path.join(ROOT, 'jd-lasvegas', 'README.md'), encoding='utf-8').read()

    def link(u):
        if is_ext(u) or u.startswith('#'):
            return u
        if u.rstrip('/') == 'guide':
            return 'guide/'
        return GH + 'jd-lasvegas/' + u
    body = f'<div class="doc-wrap" style="grid-template-columns:minmax(0,1fr)"><article class="doc"><p><a href="guide/">打开可播放的学习页 →</a></p>{md_html(text, link)}</article></div>'
    write('jd-lasvegas/index.html', page('拉斯维加斯歌词 MV 复盘', '方法复盘、执行方案和脚本', '../', body, active='方法'))


def method_page(slug, desc):
    text = open(os.path.join(ROOT, slug, 'README.md'), encoding='utf-8').read()
    title = re.match(r'#\s+(.*)', text).group(1)
    content = md_html(text, lambda u: u)
    headings = re.findall(r'<h2 id="([^"]+)">(.*?)</h2>', content)
    toc = '<nav class="toc" aria-label="做法目录"><ol>' + ''.join(
        f'<li><a href="#{E(anchor)}">{label}</a></li>' for anchor, label in headings) + '</ol></nav>'
    body = f'<div class="doc-wrap">{toc}<article class="doc">{content}</article></div>'
    write(f'{slug}/index.html', page(title, desc, '../', body, active='方法', og=f'media/{slug}.jpg'))


def screening_room_page():
    folder = os.path.join(ROOT, 'screening-room')
    languages = (
        dict(lang='zh-CN', suffix='', output='index.html', nav='做法目录',
             desc='固定机位投影、逐帧光照、真人动态采集与可复制的制作规则',
             watch='观看 34 秒完整影片', rules='复制制作规则', label='中文完整执行指令',
             copy='复制给 AI', copied='已复制中文完整指令，可以粘贴给 AI。',
             selected='已选中中文指令，请使用系统的复制操作。',
             intro='把片源和输出路径换成自己的，再交给能操作 Blender 的 AI。',
             read='展开查看完整指令', download='下载中文指令', kit='下载制作资料包',
             switch='语言', index_links='<span lang="zh-CN" aria-current="page">中文</span><a href="en.html" lang="en" hreflang="en">English</a>',
             rules_links='<span lang="zh-CN" aria-current="page">中文</span><a href="en.html#ai-rules" lang="en" hreflang="en">English</a>'),
        dict(lang='en', suffix='.en', output='en.html', nav='Guide contents',
             desc='Projector setup, precomputed lighting, volumetric capture and a copyable AI brief',
             watch='Watch the full 34-second film', rules='Copy the production brief', label='Full English production brief',
             copy='Copy for AI', copied='English brief copied. You can now paste it into your AI.',
             selected='English brief selected. Use your system’s copy command.',
             intro='Fill in your source and output paths, then give the brief to an AI that can run Blender.',
             read='Read the full brief', download='Download English brief', kit='Download production kit',
             switch='Language', index_links='<a href="./" lang="zh-CN" hreflang="zh-CN">中文</a><span lang="en" aria-current="page">English</span>',
             rules_links='<a href="./#ai-rules" lang="zh-CN" hreflang="zh-CN">中文</a><span lang="en" aria-current="page">English</span>'),
    )
    for item in languages:
        suffix = item['suffix']
        with open(os.path.join(folder, f'guide{suffix}.md'), encoding='utf-8') as file:
            guide = file.read()
        prompt_file = f'ai-prompt{suffix}.txt'
        with open(os.path.join(folder, prompt_file), encoding='utf-8') as file:
            prompt = file.read()
        title = re.match(r'#\s+(.*)', guide).group(1)
        content = md_html(guide, lambda url: url)
        headings = re.findall(r'<h2 id="([^"]+)">(.*?)</h2>', content)
        toc = f'<nav class="toc" aria-label="{E(item["nav"])}"><ol>' + ''.join(
            f'<li><a href="#{E(anchor)}">{label}</a></li>' for anchor, label in headings
        ) + f'<li><a href="#ai-rules">{E(item["rules"])}</a></li></ol></nav>'
        rules = f'''<section class="screening-rulebox" id="ai-rules" data-ai-rules aria-labelledby="screening-rules">
      <h2 id="screening-rules">{E(item["rules"])}</h2>
      <p>{E(item["intro"])}</p>
      <nav class="screening-language" aria-label="{E(item["switch"])}">{item["rules_links"]}</nav>
      <button type="button" data-copy-rules hidden>{E(item["copy"])}</button>
      <p role="status" aria-live="polite" data-copied="{E(item["copied"])}" data-selected="{E(item["selected"])}"></p>
      <details>
        <summary>{E(item["read"])}</summary>
        <textarea aria-label="{E(item["label"])}" readonly rows="12">{E(prompt)}</textarea>
      </details>
      <p><a href="{prompt_file}" download>{E(item["download"])}</a> · <a href="screening-room-kit.zip" download>{E(item["kit"])}</a></p>
    </section>'''
        body = f'''<div class="doc-wrap">{toc}<article class="doc">
      <nav class="screening-language" aria-label="{E(item["switch"])}">{item["index_links"]}</nav>
      <p><a href="../work/virtual-screening.html">{E(item["watch"])} →</a> · <a href="#ai-rules">{E(item["rules"])}</a></p>
      {content}{rules}
    </article></div>'''
        canonical = BASE + 'screening-room/' + ('en.html' if suffix else '')
        head = f'''<link rel="canonical" href="{canonical}">
<link rel="alternate" hreflang="zh-CN" href="{BASE}screening-room/">
<link rel="alternate" hreflang="en" href="{BASE}screening-room/en.html">
<link rel="stylesheet" href="method.css?v=20261208-guide">'''
        write(f'screening-room/{item["output"]}', page(
            title, item['desc'], '../', body, active='方法', og='media/virtual-screening.jpg',
            scripts='<script type="module" src="copy-rules.js?v=20261208-guide"></script>',
            lang=item['lang'], head=head,
        ))


shutil.copy(os.path.join(HERE, 'style.css'), os.path.join(ROOT, 'assets', 'style.css'))
shutil.copy(os.path.join(HERE, 'theater.js'), os.path.join(ROOT, 'assets', 'theater.js'))
home()
work_pages()
handbook()
jd_page()
method_page('cinema-albums', '影院开场、Three.js 唱片播放器与六版制作复盘')
method_page('dongguan', '东莞城市宣传片的半弧构图、逐帧动作和 32 个镇街的快切')
method_page('today-on-earth', 'Today on Earth 三维宣传片的三条技术路线、五版运镜和 60 小时双机渲染')
method_page('cinema-d-rim', '影 D 弧形巨幕厅放映 Today on Earth 的幕布边缘回光做法与片尾对照')
method_page('et5t', 'ET5T 棚拍灯光秀：实拍线性光解耦与 48 光区光传输矩阵')
method_page('night-walk', '《夜行》分段试听、五路声音分析、竹影与 CD 旋转的逐帧渲染方法')
method_page('zhaisu', '宅速翻新双屏展示的 G 版构图、网页和小程序动效、镜面反射与逐帧合成')
screening_room_page()
write('.nojekyll', '')
print('built', len(WORKS), 'works')
