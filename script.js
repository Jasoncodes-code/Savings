const STATE_KEY = 'sproutBudgetState';
let appState;
try { appState = JSON.parse(localStorage.getItem(STATE_KEY)) || {balances:{}, customBuddies:[]}; }
catch { appState = {balances:{}, customBuddies:[]}; }
appState.balances ||= {};
appState.customBuddies ||= [];

function persistState(){ localStorage.setItem(STATE_KEY, JSON.stringify(appState)); }
function savedFor(name, fallback){ return Number.isFinite(Number(appState.balances[name])) ? Number(appState.balances[name]) : fallback; }
function addStoredBuddy(data){
  const card = document.createElement('button');
  card.className = 'buddy-card'; card.dataset.buddy = data.name; card.dataset.goal = data.goal; card.dataset.saved = savedFor(data.name, data.saved || 0); card.dataset.deadline = data.deadline || 'New goal';
  card.innerHTML = `<span class="buddy-icon yellow">🌱</span><span class="buddy-name">${data.name}</span><span class="buddy-goal">${data.goalText}</span><span class="buddy-progress"><i style="width:${Math.min(100, card.dataset.saved / card.dataset.goal * 100)}%"></i></span>`;
  document.querySelector('#buddyList').insertBefore(card, document.querySelector('#addBuddyBtn'));
}
appState.customBuddies.forEach(addStoredBuddy);
document.querySelectorAll('.buddy-card').forEach(card => { card.dataset.saved = savedFor(card.dataset.buddy, Number(card.dataset.saved)); });
const buddies = document.querySelectorAll('.buddy-card');
const savedAmount = document.querySelector('#savedAmount');
const goalAmount = document.querySelector('#goalAmount');
const progressLine = document.querySelector('#progressLine');
const percentText = document.querySelector('#percentText');
const deadlineText = document.querySelector('#deadlineText');
const moneyModal = document.querySelector('#moneyModal');
const buddyModal = document.querySelector('#buddyModal');
const withdrawModal = document.querySelector('#withdrawModal');
const moneyInput = document.querySelector('#moneyInput');
const withdrawInput = document.querySelector('#withdrawInput');
const availableAmount = document.querySelector('#availableAmount');
const withdrawBuddyLabel = document.querySelector('#withdrawBuddyLabel');
const growthWarning = document.querySelector('#growthWarning');
const toast = document.querySelector('#toast');
const historyModal = document.querySelector('#historyModal');
const activityList = document.querySelector('#activityList');
const historyList = document.querySelector('#historyList');
let currentBuddy = {name:'Milo', goal:120, saved:savedFor('Milo', 78), deadline:'December 18, 2026'};
const defaultHistory = [
  {icon:'🪙', iconClass:'coin-bg', title:'Added to Milo', detail:'Today · From allowance', amount:'+$10.00', amountClass:'plus'},
  {icon:'🎁', iconClass:'gift-bg', title:'Added to Pip', detail:'Yesterday · Birthday gift', amount:'+$5.00', amountClass:'plus'},
  {icon:'⭐', iconClass:'star-bg', title:'Goal milestone reached!', detail:'Tuesday · Milo is halfway there', amount:'✦ Yay!', amountClass:'milestone'}
];
let historyEntries;
try { historyEntries = JSON.parse(localStorage.getItem('sproutHistory')) || defaultHistory; } catch { historyEntries = defaultHistory; }

function showModal(modal){ modal.hidden = false; setTimeout(() => modal.querySelector('input')?.focus(), 50); }
function hideModal(modal){ modal.hidden = true; }
function notify(message){ toast.textContent = message; toast.classList.add('show'); setTimeout(() => toast.classList.remove('show'), 2600); }
function updateWithdrawalWarning(){
  const amount = Number(withdrawInput.value);
  if (!amount || amount <= 0) { growthWarning.hidden = true; return; }
  if (amount > currentBuddy.saved) { growthWarning.textContent = `You can withdraw up to $${Number(currentBuddy.saved).toFixed(2)}.`; growthWarning.hidden = false; return; }
  const before = 0.72 + Math.min(100, currentBuddy.saved / currentBuddy.goal * 100) * 0.005;
  const after = 0.72 + Math.min(100, (currentBuddy.saved - amount) / currentBuddy.goal * 100) * 0.005;
  const shrink = Math.max(1, Math.round((1 - after / before) * 100));
  growthWarning.textContent = `Warning: this will make ${currentBuddy.name}'s tree about ${shrink}% smaller.`;
  growthWarning.hidden = false;
}
function historyRow(entry){
  return `<div class="activity-row"><span class="activity-emoji ${entry.iconClass}">${entry.icon}</span><div><strong>${entry.title}</strong><small>${entry.detail}</small></div><b class="${entry.amountClass}">${entry.amount}</b></div>`;
}
function renderHistory(){
  activityList.innerHTML = historyEntries.slice(0, 4).map(historyRow).join('');
  historyList.innerHTML = historyEntries.map(historyRow).join('');
}
function recordHistory(entry){
  historyEntries.unshift(entry);
  localStorage.setItem('sproutHistory', JSON.stringify(historyEntries));
  renderHistory();
}
function setBuddy(card){
  buddies.forEach(item => item.classList.remove('active')); card.classList.add('active');
  currentBuddy = {name:card.dataset.buddy, goal:Number(card.dataset.goal), saved:savedFor(card.dataset.buddy, Number(card.dataset.saved)), deadline:card.dataset.deadline};
  renderBuddy();
}
function renderBuddy(){
  const pct = Math.min(100, Math.round(currentBuddy.saved / currentBuddy.goal * 100));
  savedAmount.textContent = currentBuddy.saved % 1 ? currentBuddy.saved.toFixed(2) : currentBuddy.saved;
  goalAmount.textContent = currentBuddy.goal;
  progressLine.style.width = `${pct}%`; percentText.textContent = `${pct}%`;
  deadlineText.textContent = currentBuddy.deadline.includes(',') ? currentBuddy.deadline : `${currentBuddy.deadline}, 2026`;
  document.querySelector('.leaf-label').textContent = `${currentBuddy.name.toUpperCase()}'S MONEY TREE`;
  document.querySelector('.tree-scene').style.setProperty('--tree-scale', (0.72 + pct * 0.005).toFixed(2));
  availableAmount.textContent = Number(currentBuddy.saved).toFixed(2);
  withdrawBuddyLabel.textContent = `${currentBuddy.name.toUpperCase()}'S MONEY TREE`;
}
buddies.forEach(card => card.addEventListener('click', () => setBuddy(card)));
document.querySelector('#logMoneyBtn').addEventListener('click', () => { moneyInput.value = ''; showModal(moneyModal); });
document.querySelector('#withdrawMoneyBtn').addEventListener('click', () => {
  withdrawInput.value = '';
  growthWarning.hidden = true;
  renderBuddy();
  showModal(withdrawModal);
});
withdrawInput.addEventListener('input', updateWithdrawalWarning);
document.querySelectorAll('[data-amount]').forEach(button => button.addEventListener('click', () => moneyInput.value = button.dataset.amount));
document.querySelector('#saveMoneyBtn').addEventListener('click', () => {
  const amount = Number(moneyInput.value);
  if (!amount || amount <= 0) { moneyInput.focus(); return; }
  currentBuddy.saved = Math.min(currentBuddy.goal, currentBuddy.saved + amount);
  const selected = document.querySelector('.buddy-card.active');
  selected.dataset.saved = currentBuddy.saved;
  appState.balances[currentBuddy.name] = currentBuddy.saved; persistState();
  selected.querySelector('.buddy-progress i').style.width = `${Math.min(100, currentBuddy.saved / currentBuddy.goal * 100)}%`;
  recordHistory({icon:'🪙', iconClass:'coin-bg', title:`Added to ${currentBuddy.name}`, detail:'Just now · Money added', amount:`+$${amount.toFixed(2)}`, amountClass:'plus'});
  renderBuddy(); hideModal(moneyModal); notify(`+$${amount.toFixed(2)} added! Your tree is growing 🌱`);
});
document.querySelector('#confirmWithdrawBtn').addEventListener('click', () => {
  const amount = Number(withdrawInput.value);
  if (!amount || amount <= 0) { withdrawInput.focus(); return; }
  if (amount > currentBuddy.saved) {
    notify(`You can withdraw up to $${Number(currentBuddy.saved).toFixed(2)}.`);
    return;
  }
  currentBuddy.saved = Math.max(0, currentBuddy.saved - amount);
  const selected = document.querySelector('.buddy-card.active');
  selected.dataset.saved = currentBuddy.saved;
  appState.balances[currentBuddy.name] = currentBuddy.saved; persistState();
  selected.querySelector('.buddy-progress i').style.width = `${Math.min(100, currentBuddy.saved / currentBuddy.goal * 100)}%`;
  recordHistory({icon:'↘', iconClass:'withdrawal-bg', title:`Withdrew from ${currentBuddy.name}`, detail:'Just now · Money taken out', amount:`-$${amount.toFixed(2)}`, amountClass:'withdrawal'});
  renderBuddy(); hideModal(withdrawModal); notify(`-$${amount.toFixed(2)} withdrawn from ${currentBuddy.name}.`);
});
document.querySelector('#addBuddyBtn').addEventListener('click', () => showModal(buddyModal));
document.querySelector('#createBuddyBtn').addEventListener('click', () => {
  const name = document.querySelector('#buddyNameInput').value.trim(); const goal = document.querySelector('#buddyGoalInput').value.trim();
  if (!name || !goal) return;
  appState.customBuddies.push({name, goalText:goal, goal:50, saved:0, deadline:'New goal'}); persistState();
  const card = document.createElement('button'); card.className = 'buddy-card'; card.dataset.buddy = name; card.dataset.goal = 50; card.dataset.saved = 0; card.dataset.deadline = 'New goal';
  card.innerHTML = `<span class="buddy-icon yellow">🌱</span><span class="buddy-name">${name}</span><span class="buddy-goal">${goal}</span><span class="buddy-progress"><i style="width:0%"></i></span>`;
  document.querySelector('#buddyList').insertBefore(card, document.querySelector('#addBuddyBtn')); card.addEventListener('click', () => setBuddy(card));
  hideModal(buddyModal); document.querySelector('#buddyNameInput').value=''; document.querySelector('#buddyGoalInput').value=''; notify(`${name} joined your crew! ✨`);
});
document.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', () => hideModal(document.querySelector(`#${button.dataset.close}`))));
document.querySelectorAll('.modal-backdrop').forEach(backdrop => backdrop.addEventListener('click', e => { if (e.target === backdrop) hideModal(backdrop); }));
document.querySelector('#historyBtn').addEventListener('click', () => { renderHistory(); showModal(historyModal); });
document.querySelector('#manageBtn').addEventListener('click', () => notify('Buddy management is coming soon ✨'));
renderBuddy();
renderHistory();
