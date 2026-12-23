async function show(choose) {
  const out = document.querySelector("pre");
  try {
    if (choose) await window.study408.choosePack();
    out.textContent = JSON.stringify(await window.study408.status(), null, 2);
  } catch (e) {
    out.textContent = e.message;
  }
}
document.querySelector("button").onclick = () => show(true);
show(false);
