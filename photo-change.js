// Student की photo बदलना
(()=>{
const details = window.openStudentDetails;
const pick = document.createElement('input');
pick.type = 'file'; pick.accept = 'image/*'; pick.hidden = true;
document.body.appendChild(pick);

// photo को छोटा करें ताकि database भारी न हो
const shrink = file => new Promise((ok, no) => {
  const img = new Image(), url = URL.createObjectURL(file);
  img.onload = () => {
    const k = Math.min(1, 500 / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    x.drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url);
    ok(c.toDataURL('image/jpeg', 0.85));
  };
  img.onerror = () => { URL.revokeObjectURL(url); no(new Error('यह photo खुल नहीं रही')); };
  img.src = url;
});

window.openStudentDetails = (key, ev) => {
  if (ev.target.type === 'checkbox' || ev.target.closest('.card-header')) return;
  details(key, ev);
  const u = usersData.find(s => s.id === key);
  if (!u) return;
  const b = document.createElement('button');
  b.className = 'btn btn-green';
  b.style.cssText = 'width:100%;margin-bottom:10px';
  b.textContent = '📷 Photo बदलें';
  b.onclick = () => {
    pick.value = '';
    pick.onchange = async () => {
      const file = pick.files[0];
      if (!file) return;
      try {
        const photo = await shrink(file);
        if (!confirm(u.name + ' की photo बदलें?')) return;
        await db.ref('students/' + u.id).update({ profilePicture: photo });
        closeDetailModal();
        alert('Photo बदल गई');
      } catch (e) { alert('Error: ' + e.message); }
    };
    pick.click();
  };
  document.getElementById('detail-content').prepend(b);
};
})();
