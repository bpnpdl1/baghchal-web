// English / Nepali switch for the video guide (home, guide and about pages).
// Without JavaScript the language links simply open the video on YouTube.
document.querySelectorAll('[data-video-player]').forEach(player => {
  const frame = player.querySelector('iframe');
  const holder = frame.parentElement;
  const links = player.querySelectorAll('[data-video-id]');

  links.forEach(link => link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    if (link.getAttribute('aria-current') === 'true') return;
    links.forEach(other => other.removeAttribute('aria-current'));
    link.setAttribute('aria-current', 'true');

    const src = `https://www.youtube.com/embed/${link.dataset.videoId}?autoplay=1`;
    // Swapping the src while detached keeps the change out of the Back button history.
    frame.remove();
    frame.title = link.dataset.videoTitle;
    if (frame.dataset.src) frame.dataset.src = src; // the guide dialog reloads from this
    frame.src = src;
    holder.append(frame);
  }));
});
