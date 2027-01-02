# 夜行 · 一张 CD 转十二圈

两分钟，36 小节。试着盯住光盘外圈的一道白光，再听第 9 小节的第一下底鼓。印着竹林的碟面一直在转，白光停在原处。敲击声响起时，机身上的叶影仍按自己的速度摇动。

<div class="nw-listen">
<video id="nw-film" controls playsinline preload="metadata" width="1920" height="1080" style="display:block;width:100%;height:auto" poster="../media/night-walk.jpg" src="../media/night-walk.mp4" aria-label="夜行 ED-1 禅堂静坐完整版"></video>
<div class="nw-times" role="group" aria-label="跳转到试听位置">
<button type="button" data-at="0">00:00　木质敲击</button>
<button type="button" data-at="12.5">00:12.5　弦音进场前</button>
<button type="button" data-at="23.333333">00:23.3　第 8 小节</button>
<button type="button" data-at="25.833333">00:25.8　鼓点前一拍</button>
</div>
<p class="nw-tip" aria-live="polite">选一处开始播放。先听声音，再看右边哪一行先动。</p>
</div>
<style>
.nw-times{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,15rem),1fr));gap:1px;background:var(--line-on-white);border:1px solid var(--line-on-white)}
.nw-times button{border:0;background:#fff;color:#111;text-align:left;font:500 .93rem/1.5 var(--body);padding:.85rem 1rem;cursor:pointer;min-height:48px}
.nw-times button:hover,.nw-times button:focus-visible,.nw-times button[aria-current]{background:#111;color:#fff}
.nw-times button:focus-visible{outline:2px solid #fff;outline-offset:-5px}
.nw-tip{font-size:.92rem;color:var(--mute-on-white);min-height:3em}
</style>
<script src="cues.js" defer></script>

[打开作品页](../work/night-walk.html)　[读工作室手册第 08 章 · 音乐制作与混音](../handbook/08-music.html)

## 先听一拍，再看一拍

从 25.83 秒开始听。第一拍先留给弦音，下一拍才进底鼓和高频打击。把这两拍连在一起，就能听清鼓落下时，之前那根弦还有没有余音。回到 23.33 秒，观察左边最后一个音符怎样交给下一小节的第一个音符。

录制时选用 ED-1 原调重奏版。我们保留了前奏的音高和弦音的触弦感。检查打击乐时，先固定这两层的音量，再调整鼓的起音。这样每次比较都能听出究竟改了什么。

## 从五路声音到五行图形

以 48 kHz 的双声道工程为准，每 1,600 个采样点取一次均方根振幅，每秒得到 30 组数据。每路用自己的第 99.75 百分位做归一化基准，再将过大的值限制在 1。这样，落得很轻的沙锤也看得见。各路标尺独立，不能用图形大小比较乐器之间的真实响度。

| 面板 | 取什么信号 | 看哪里 |
|---|---|---|
| MALLET | 和声与敲击层的 940–4,850 Hz | 圆环依次扩开，留下击打的先后 |
| GUITAR | 弦音层的 650–4,900 Hz | 线束随拨弦撑开，余音慢慢收窄 |
| BASS | 贝斯轨 | 低音持续时，曲线保持展开 |
| KICK | 底鼓轨 | 看圆圈起跳，再看短竖线向后退 |
| HIGH PERC. | 沙锤、金属声与拍击叠加 | 细密的峰值跟着短促的高频动作 |

我们让弦音的显示衰减时间常数取 290 毫秒，底鼓取 180 毫秒，高频打击取 140 毫秒。视频每秒画 60 帧，两次测量之间做线性插值。图形有长短，乐器就容易分辨。底部整曲波形另分 600 格，每格代表 0.2 秒。

## 让音符自己亮起来

72 BPM、4/4 拍，每小节长 3⅓ 秒。把每小节分成 16 个时间窗，先看弦音，声音太弱时再看和声层。给分析窗加汉宁窗，在约 148–636 Hz 里找能量最强的频率，取最接近的音名。泛音也可能成为峰值，这行谱适合跟听，不能直接当演奏总谱。

左屏只放八个位置，每格先后显示两个时间窗的结果。我们删掉了移动的长方形。音符先变亮，到拍后约 70 毫秒升到最高点，向上移动约 4 个设计像素，再轻轻落回去。谱线和加线始终留在原位。换小节时，每个位置的音头沿纵向滑到新音高。

## 让白光停住，让叶子有风

木纹、机身和旋钮先画成固定底板。碟面绕圆心旋转，最上面再盖一层银白反光和压盘。检查时拿手指指住一处高光，等竹林转过半圈，亮边仍应留在指尖。

竹影由四根枝条和 48 片叶子组成。每片叶子继承枝条的角度，再按离枝根的距离延迟一点，叠加很小的摆动。准备三种虚化程度的叶片，先画到一张透明画布，再统一叠到机身上。叶片交叠的地方不会忽然变成一团黑。

## 用帧号锁住两分钟

一圈 10 秒，正好 600 帧。每帧前进 0.6°。把时间和转角都从同一个帧号算出来，机器偶尔算慢了也不会跳过下一帧。

~~~text
time = frame / 60
angle = 2 × π × (frame mod 600) / 600
sample = frame × 800
~~~

对匀速转动的印刷层，在半帧曝光范围内取七个角度平均，模拟 180° 快门。高反差的竹叶边缘会稍微柔和。压盘、谱线和文字保持清楚。第 0 帧到第 7,199 帧刚好两分钟，片尾不用再添一帧重复的正面。

交片时看三处。第 10 秒检查碟面是否匀速通过正面，第 26.67 秒听底鼓与 KICK 是否同时起跳，最后看时间轴有没有走到最右边。成片采用 1920 × 1080、60 fps、H.264 和 48 kHz 立体声 AAC。

[回到《夜行》作品页](../work/night-walk.html)　[继续读音乐制作与混音](../handbook/08-music.html)
