// This small, separate gallery keeps the engineering reference photographs off the first load.
const dialog = document.getElementById('prototype');
const open = document.getElementById('prototype-open');
const close = document.getElementById('prototype-close');
const choices = [...dialog.querySelectorAll('[data-photo]')];
const figures = [...dialog.querySelectorAll('figure')];
function selectPhoto(index) {
  for (const [i, figure] of figures.entries()) {
    figure.hidden = i !== index;
    choices[i].setAttribute('aria-pressed', String(i === index));
  }
  const image = figures[index].querySelector('img');
  if (!image.hasAttribute('src')) image.src = image.dataset.src;
}
open.addEventListener('click', () => {
  selectPhoto(0);
  dialog.showModal();
  close.focus({ preventScroll: true });
});
close.addEventListener('click', () => dialog.close());
choices.forEach((button, index) => button.addEventListener('click', () => selectPhoto(index)));
dialog.addEventListener('click', (event) => {
  if (event.target === dialog) {
    const rect = dialog.getBoundingClientRect();
    if (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    )
      dialog.close();
  }
});
