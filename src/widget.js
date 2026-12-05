function render(data) {
  document.querySelector('#temperature').textContent = data.temperature;
  document.querySelector('#city').textContent = data.city;
  document.querySelector('#weatherIcon').textContent = data.icon;
}
window.weatherDesktop.getWidgetData().then(render).catch((error) => {
  document.querySelector('#city').textContent = `Không tải được widget: ${error.message}`;
});
window.weatherDesktop.onWidgetUpdate(render);
document.querySelector('#closeWidget').addEventListener('click', () => window.weatherDesktop.closeWidget());
document.querySelector('.widget').addEventListener('dblclick', () => window.weatherDesktop.showMain());
