// The lines under the loading bar. Three stages follow the real bar, each shows four lines, most of them in random order.
// The lines change by a CSS animation of opacity, which the browser runs beside the page, so they keep changing while the city is being built.
(() => {
  const box = document.getElementById('wait'),
    bar = document.getElementById('bar');
  if (!box || !bar || window.JUMP) return;
  let ru = false;
  try {
    ru = localStorage.getItem('jaffa-ui') === 'ru';
  } catch {}
  const plain = (window.LOOK || (/real/.test(location.hash) ? 'real' : 'magic')) === 'real';
  // the page is written for the magical look: until the ordinary one has put in its own words, only its name is shown
  if (plain) {
    document.head.append(
      Object.assign(document.createElement('style'), {
        textContent:
          '.await-real body:not(.world-real) :is(#lead,#keys){visibility:hidden}.await-real body:not(.world-real) #go{color:transparent}' +
          (ru ? '.await-real body:not(.world-real) #h1{visibility:hidden}' : ''),
      }),
    );
    document.documentElement.classList.add('await-real');
    if (!ru) document.title = document.getElementById('h1').textContent = 'Jaffa, Jerusalem Boulevard';
  }
  const SAY = plain
    ? [
        [
          ['Calling the local cats', 'Подзываем местных кошек'],
          ['Asking passers-by to act natural', 'Просим прохожих вести себя естественно'],
          ['Waking up the neighbours', 'Будим соседей'],
          ['Asking the cats who is in charge. They are', 'Выясняем с кошками, кто тут главный. Они'],
        ],
        [
          ['Building Jaffa, stone by stone', 'Строим Яффо, камень за камнем'],
          ['Hanging laundry on the balconies', 'Развешиваем бельё на балконах'],
          ['Looking for parking. Still looking', 'Ищем парковку. Всё ещё ищем'],
          ['Asking the tram to wait a minute', 'Просим трамвай подождать минутку'],
        ],
        [
          ['Packing the hookahs in the cafés', 'Забиваем кальяны в кафе'],
          ['Haggling at the flea market', 'Торгуемся на блошином рынке'],
          ['Arguing about the best hummus', 'Спорим, где лучший хумус'],
          ['Stacking Jaffa oranges', 'Складываем яффские апельсины'],
        ],
        [
          ['Shooing the clouds off the sky', 'Отгоняем облака с неба'],
          ['Winding up the Clock Tower', 'Заводим Часовую башню'],
          ['Turning on the street lamps', 'Включаем фонари'],
          ['Sweeping beach sand off the pavement', 'Сметаем пляжный песок с тротуара'],
        ],
      ]
    : [
        [
          ['Calling the local cats. They will think about it', 'Подзываем местных кошек. Они думают'],
          ['Waking the lamplighter', 'Будим фонарщика'],
          ['Brushing the dust off the pointed hats', 'Стряхиваем пыль с остроконечных шляп'],
          ['Feeding the owls', 'Кормим сов'],
        ],
        [
          ['Building Jaffa, almost without spells', 'Строим Яффо, почти без заклинаний'],
          ['Asking the balconies not to fly away', 'Просим балконы не улетать'],
          ['Putting the night tram back on its rails', 'Ставим ночной трамвай на рельсы'],
          ['Telling the portraits to stop gossiping', 'Просим портреты не сплетничать'],
        ],
        [
          ['Packing the hookahs with moonlight', 'Забиваем кальяны лунным светом'],
          ['Haggling over a used flying carpet', 'Торгуемся за подержанный ковёр-самолёт'],
          ['Arguing about hummus. Magic is no help', 'Спорим о хумусе. Магия не помогает'],
          ['Tying the sky market down', 'Привязываем небесный рынок покрепче'],
        ],
        [
          ['Shooing the clouds off the sky with a broom', 'Отгоняем облака с неба метлой'],
          ['Winding up the Clock Tower', 'Заводим Часовую башню'],
          ['Pouring light into the lanterns', 'Наливаем свет в фонари'],
          ['Catching the last loose spell', 'Ловим последнее сбежавшее заклинание'],
        ],
      ];
  SAY.splice(0, 2, [
    SAY[0][0],
    SAY[1][0],
    ...[...SAY[0].slice(1), ...SAY[1].slice(1)].sort(() => Math.random() - 0.5).slice(0, 2),
  ]); // people and houses are one long step
  const FROM = [0, 90, 96];
  let now = -1,
    since = 0,
    timer = 0,
    top = 0;
  const show = () => {
    timer = 0;
    const v = top;
    let k = 0;
    while (k < 2 && v >= FROM[k + 1]) k++;
    if (k <= now) return;
    const left = now < 0 ? 0 : 1300 - (performance.now() - since);
    if (left > 0) {
      timer = setTimeout(show, left);
      return;
    } // a line stays long enough to be read
    now = k;
    since = performance.now();
    const [first, ...rest] = SAY[k];
    if (k) rest.sort(() => Math.random() - 0.5);
    box.replaceChildren(
      ...[first, ...rest].map((t, i) => {
        const s = document.createElement('span');
        s.textContent = t[ru ? 1 : 0] + '…';
        s.style.animationDelay = i * 2 + 's';
        return s;
      }),
    );
  };
  show();
  const eye = new MutationObserver(() => {
    const v = parseFloat(bar.style.width) || 0;
    if (v < top) bar.style.width = top + '%';
    else top = v; // files come in any order, the bar only moves forward
    if (document.body.classList.contains('ready')) {
      eye.disconnect();
      clearTimeout(timer);
      box.replaceChildren();
    } else if (!timer) show();
  });
  eye.observe(bar, { attributes: true, attributeFilter: ['style'] });
  eye.observe(document.body, { attributes: true, attributeFilter: ['class'] });
})();
