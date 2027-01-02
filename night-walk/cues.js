(() => {
  const video = document.querySelector('#nw-film')
  const buttons = [...document.querySelectorAll('.nw-times [data-at]')]
  const tip = document.querySelector('.nw-tip')
  const hints = [
    '先看橙键按下，再看光盘从静止开始加速。',
    '约 13.3 秒，弦音和贝斯一起进来。看两行曲线收尾的速度。',
    '第 8 小节开始了。只看音头的起落，等它换到下一行。',
    '再等一拍。约 26.7 秒，底鼓和高频打击同时出现。',
    '看左上和右下的叶影。强段里，叶尖的摆动比间奏更快。',
    '留意最后一秒。碟面减速停住，橙色键弹高，再回落到静止位置。'
  ]
  buttons.forEach((button, i) => button.addEventListener('click', () => {
    buttons.forEach(b => b.removeAttribute('aria-current'))
    button.setAttribute('aria-current', 'true')
    tip.textContent = hints[i]
    video.currentTime = Number(button.dataset.at)
    video.play().catch(error => {
      if (error.name !== 'AbortError') tip.textContent = '请按视频上的播放键，从所选位置开始试听。'
    })
  }))
})()
