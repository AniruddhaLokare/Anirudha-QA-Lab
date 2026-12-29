// Compact crew row: touch devices get the speech bubble on first tap,
// second tap follows the link to the member's section.
(function () {
  var avatars = document.querySelectorAll('.crew-avatar');
  var coarse = window.matchMedia('(hover: none)').matches;
  avatars.forEach(function (avatar) {
    avatar.addEventListener('click', function (event) {
      if (!coarse) return;
      if (!avatar.classList.contains('show-bubble')) {
        event.preventDefault();
        avatars.forEach(function (other) { other.classList.remove('show-bubble'); });
        avatar.classList.add('show-bubble');
      }
    });
  });
  document.addEventListener('click', function (event) {
    if (!event.target.closest('.crew-avatar')) {
      avatars.forEach(function (avatar) { avatar.classList.remove('show-bubble'); });
    }
  });
})();
