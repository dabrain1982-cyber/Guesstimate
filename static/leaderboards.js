document.querySelectorAll("[data-leaderboards]").forEach((leaderboard) => {
  const bindTabs = (container, tabSelector, panelSelector, tabKey, panelKey) => {
    const tabs = [...container.querySelectorAll(tabSelector)];
    const panels = [...container.querySelectorAll(panelSelector)];
    const select = (selected) => {
      tabs.forEach(tab => {
        tab.setAttribute('aria-selected', String(tab === selected));
        tab.tabIndex = tab === selected ? 0 : -1;
      });
      panels.forEach(panel => { panel.hidden = panel.dataset[panelKey] !== selected.dataset[tabKey]; });
    };
    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => select(tab));
      tab.addEventListener('keydown', event => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault();
        const nextIndex = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 :
          (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
        tabs[nextIndex].focus();
        select(tabs[nextIndex]);
      });
    });
  };
  bindTabs(leaderboard, '[data-leaderboard-group]', '[data-leaderboard-group-panel]', 'leaderboardGroup', 'leaderboardGroupPanel');
  leaderboard.querySelectorAll('[data-leaderboard-group-panel]').forEach(group =>
    bindTabs(group, '[data-leaderboard-tab]', '[data-leaderboard-panel]', 'leaderboardTab', 'leaderboardPanel'));
});

document.querySelectorAll("[data-week-date]").forEach((tally) => {
  const date = new Date(`${tally.dataset.weekDate}T12:00:00`);
  const day = date.getDay() || 7;
  const addGroup = (count, crossed = false) => {
    const group = document.createElement("span");
    group.className = `tally-group${crossed ? " is-five" : ""}`;
    group.setAttribute("aria-hidden", "true");
    for (let mark = 0; mark < count; mark += 1) group.append(document.createElement("i"));
    tally.append(group);
  };
  addGroup(Math.min(day, 4), day >= 5);
  if (day > 5) addGroup(day - 5);
  tally.setAttribute("aria-label", `Wochentag ${day} von 7`);
});

// The outside follows the complete player column; complete ranking cards scale together.
document.querySelectorAll('.home-variant-a [data-leaderboards]').forEach(board => {
  const stage=board.closest('.variant-a-stage');
  const player=stage?.querySelector('.home-player-column');
  const panel=board.closest('.variant-a-ranking');
  const showcase=stage?.querySelector('.variant-a-showcase');
  if(!player||!panel)return;
  const lists=[...board.querySelectorAll('.rank-list')];
  let scheduled=false;
  const set=(element,key,value)=>{
    if(element.style.getPropertyValue(key)!==value)element.style.setProperty(key,value);
  };
  const fit=()=>{
    scheduled=false;
    const characterHeight=player.querySelector('.profile-window-copy').getBoundingClientRect().height;
    const height=player.getBoundingClientRect().height;
    set(stage,'--home-panel-height',`${height}px`);
    set(stage,'--home-showcase-height',`${characterHeight}px`);
    if(showcase){
      const frame=showcase.parentElement;
      const scale=Math.min(1,frame.clientWidth/610,characterHeight/showcase.offsetHeight);
      set(frame,'--home-showcase-scale',String(scale));
    }
    lists.forEach(list=>{
      if(!list.getClientRects().length)return;
      const panelStyle=getComputedStyle(panel), listStyle=getComputedStyle(list);
      const available=panel.getBoundingClientRect().top+height
        -parseFloat(panelStyle.paddingBottom)-parseFloat(panelStyle.borderBottomWidth)
        -list.getBoundingClientRect().top;
      if(available<=0)return;
      const count=Math.min(8,Math.max(3,Math.floor((available+8)/58)));
      const rows=[...list.children],visible=rows.slice(0,count);
      if(!visible.length)return;
      const natural=visible.at(-1).offsetTop+visible.at(-1).offsetHeight-visible[0].offsetTop
        +parseFloat(listStyle.paddingTop)+parseFloat(listStyle.paddingBottom);
      const scale=Math.min(1,available/natural);
      set(list,'--ranking-scale',String(scale));
      set(list,'--ranking-list-height',`${natural}px`);
      list.tabIndex=rows.length>count?0:-1;
    });
  };
  const schedule=()=>{if(!scheduled){scheduled=true;requestAnimationFrame(fit)}};
  const observer=new ResizeObserver(schedule);
  observer.observe(player);observer.observe(panel);if(showcase)observer.observe(showcase);
  board.addEventListener('click',schedule);
  window.addEventListener('resize',schedule);
  document.fonts.ready.then(schedule);schedule();
});
