/* This file is part of Jeedom.
 *
 * Jeedom is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * Jeedom is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with Jeedom. If not, see <http://www.gnu.org/licenses/>.
 */

// Signale à Jeedom que la configuration de l'équipement a été modifiée
//
function markGardienModified() {
  if (typeof jeeFrontEnd !== 'undefined') {
    jeeFrontEnd.modifyWithoutSave = true;
  }
}

// Exécute les balises <script> injectées dynamiquement dans un conteneur sans fuite dans document.body
//
function executeEmbeddedScripts(container) {
  const scripts = container.querySelectorAll('script');
  scripts.forEach(function (script) {
    const newScript = document.createElement('script');
    if (script.src) {
      newScript.src = script.src;
    } else {
      newScript.textContent = script.textContent;
    }
    script.parentNode.replaceChild(newScript, script);
  });
}

// Retourne le HTML de l'icône de statut (avec indicateur orange si en cours de tolérance)
//
function getStatusIconHtml(state, failcount, tolerance) {
  const fails = Number(failcount) || 0;
  const tol = Math.max(1, Number(tolerance) || 1);

  if (state === 'KO') {
    return '<i class="far fa-thumbs-down" style="color: red !important;" title="KO"></i>';
  }
  if (fails > 0 && tol > 1) {
    return '<i class="fas fa-exclamation-circle" style="color: orange !important;" title="' + fails + '/' + tol + '"></i>';
  }
  if (state === 'OK') {
    return '<i class="far fa-thumbs-up" style="color: green !important;" title="OK"></i>';
  }
  return '<i class="far fa-question-circle" style="color: blue !important;" title="Inconnu"></i>';
}

// Réinitialise l'état visuel et caché d'une ligne de surveillance lors d'un changement de cible
//
function resetMonitoringRowState(row) {
  const stateInput = row.querySelector('.expressionAttr[data-l1key="options"][data-l2key="state"]');
  const calculInput = row.querySelector('.expressionAttr[data-l1key="options"][data-l2key="calcul"]');
  const failCountInput = row.querySelector('.expressionAttr[data-l1key="options"][data-l2key="failcount"]');
  const calculLabel = row.querySelector('.gardien-calcul-label');
  const statusIcon = row.querySelector('.gardien-status-icon');

  if (stateInput) stateInput.value = 'Inconnu';
  if (calculInput) calculInput.value = '';
  if (failCountInput) failCountInput.value = '0';
  if (calculLabel) calculLabel.textContent = '';
  if (statusIcon) statusIcon.innerHTML = getStatusIconHtml('Inconnu', 0, 1);
}

// Délégation d'événements pour les onglets Actions et Surveillance
//
(function initGardienEvents() {
  const actionsTab = document.getElementById('actionstab');
  if (actionsTab) {
    actionsTab.addEventListener('click', function (event) {
      const addBtn = event.target.closest('.addAction');
      if (addBtn) {
        addAction({}, addBtn.getAttribute('data-type'));
        markGardienModified();
        return;
      }

      const removeBtn = event.target.closest('.bt_removeAction');
      if (removeBtn) {
        const type = removeBtn.getAttribute('data-type');
        const row = removeBtn.closest('.' + type);
        if (row) {
          row.remove();
          markGardienModified();
        }
        return;
      }

      const selectBtn = event.target.closest('.listCmdAction');
      if (selectBtn) {
        const type = selectBtn.getAttribute('data-type');
        const row = selectBtn.closest('.' + type);
        const inputEl = row ? row.querySelector('.expressionAttr[data-l1key="cmd"]') : null;
        if (!inputEl) return;

        jeedom.cmd.getSelectModal({ cmd: { type: 'action' } }, function (result) {
          inputEl.value = result.human;
          markGardienModified();
          jeedom.cmd.displayActionOption(inputEl.value, '', function (html) {
            const optionsContainer = row.querySelector('.actionOptions');
            if (optionsContainer) {
              optionsContainer.innerHTML = html;
              executeEmbeddedScripts(optionsContainer);
            }
          });
        });
      }
    });
  }

  const surveillanceTab = document.getElementById('surveillancetab');
  if (surveillanceTab) {
    surveillanceTab.addEventListener('click', function (event) {
      const addEqBtn = event.target.closest('.addEquipment');
      if (addEqBtn) {
        addEquipment({}, addEqBtn.getAttribute('data-type'));
        markGardienModified();
        return;
      }

      const removeEqBtn = event.target.closest('.bt_removeEquipment');
      if (removeEqBtn) {
        const type = removeEqBtn.getAttribute('data-type');
        const row = removeEqBtn.closest('.' + type);
        if (row) {
          row.remove();
          markGardienModified();
        }
        return;
      }

      const selectEqBtn = event.target.closest('.listEquipment');
      if (selectEqBtn) {
        const type = selectEqBtn.getAttribute('data-type');
        const row = selectEqBtn.closest('.' + type);
        const inputEl = row ? row.querySelector('.expressionAttr[data-l1key="eqLogic"]') : null;
        if (!inputEl) return;

        jeedom.eqLogic.getSelectModal({ options: {} }, function (result) {
          if (inputEl.value !== result.human) {
            inputEl.value = result.human;
            resetMonitoringRowState(row);
            markGardienModified();
          }
        });
        return;
      }

      const addCmdBtn = event.target.closest('.addCommand');
      if (addCmdBtn) {
        addInfo({}, addCmdBtn.getAttribute('data-type'));
        markGardienModified();
        return;
      }

      const removeInfoBtn = event.target.closest('.bt_removeInfo');
      if (removeInfoBtn) {
        const type = removeInfoBtn.getAttribute('data-type');
        const row = removeInfoBtn.closest('.' + type);
        if (row) {
          row.remove();
          markGardienModified();
        }
        return;
      }

      const selectInfoBtn = event.target.closest('.listCmdInfo');
      if (selectInfoBtn) {
        const type = selectInfoBtn.getAttribute('data-type');
        const row = selectInfoBtn.closest('.' + type);
        const inputEl = row ? row.querySelector('.expressionAttr[data-l1key="cmd"]') : null;
        if (!inputEl) return;

        jeedom.cmd.getSelectModal({ cmd: { type: 'info' } }, function (result) {
          if (inputEl.value !== result.human) {
            inputEl.value = result.human;
            resetMonitoringRowState(row);
            markGardienModified();
          }
        });
        return;
      }

      const addPingBtn = event.target.closest('.addPing');
      if (addPingBtn) {
        addPing({}, addPingBtn.getAttribute('data-type'));
        markGardienModified();
        return;
      }

      const removePingBtn = event.target.closest('.bt_removePing');
      if (removePingBtn) {
        const type = removePingBtn.getAttribute('data-type');
        const row = removePingBtn.closest('.' + type);
        if (row) {
          row.remove();
          markGardienModified();
        }
      }
    });

    // Réinitialise l'état uniquement si l'utilisateur modifie manuellement le champ cible au clavier
    // (ignore les événements 'change' synthétiques émis par setJeeValues lors du chargement)
    //
    surveillanceTab.addEventListener('change', function (event) {
      if (!event.isTrusted) {
        return;
      }
      const targetInput = event.target.closest(
        '.expressionAttr[data-l1key="eqLogic"], .expressionAttr[data-l1key="cmd"], .expressionAttr[data-l1key="host"]'
      );
      if (targetInput) {
        const type = targetInput.getAttribute('data-type');
        const row = type ? targetInput.closest('.' + type) : null;
        if (row) {
          resetMonitoringRowState(row);
          markGardienModified();
        }
      }
    });
  }
})();

// Add command
//
function addCmdToTable(_cmd) {
  const tableCmd = document.getElementById('table_cmd');
  if (tableCmd == null) return;

  if (tableCmd.querySelector('thead') == null) {
    let table = '<thead>';
    table += '<tr>';
    table += '<th>{{Id}}</th>';
    table += '<th>{{Nom}}</th>';
    table += '<th>{{Type}}</th>';
    table += '<th>{{Paramètres}}</th>';
    table += '<th>{{Etat}}</th>';
    table += '<th>{{Action}}</th>';
    table += '</tr>';
    table += '</thead>';
    table += '<tbody>';
    table += '</tbody>';
    tableCmd.insertAdjacentHTML('beforeend', table);
  }

  if (!isset(_cmd)) {
    _cmd = { configuration: {} };
  }
  if (!isset(_cmd.configuration)) {
    _cmd.configuration = {};
  }

  let tr = '';
  tr += '<td style="min-width:50px;width:70px;">';
  tr += '<span class="cmdAttr" data-l1key="id"></span>';
  tr += '</td>';
  tr += '<td>';
  tr += '<div class="row">';
  tr += '<div class="col-sm-6">';
  tr += '<a class="cmdAction btn btn-default btn-sm" data-l1key="chooseIcon"><i class="fa fa-flag"></i> {{Icône}}</a>';
  tr += '<span class="cmdAttr" data-l1key="display" data-l2key="icon" style="margin-left : 10px;"></span>';
  tr += '</div>';
  tr += '<div class="col-sm-6">';
  tr += '<input class="cmdAttr form-control input-sm" data-l1key="name">';
  tr += '</div>';
  tr += '</div>';
  tr += '<select class="cmdAttr form-control input-sm" data-l1key="value" style="display : none;margin-top : 5px;" title="{{La valeur de la commande vaut par défaut la commande}}">';
  tr += '<option value="">{{Aucune}}</option>';
  tr += '</select>';
  tr += '</td>';
  tr += '<td>';
  tr += '<span class="type" type="' + init(_cmd.type) + '">' + jeedom.cmd.availableType() + '</span>';
  tr += '<span class="subType" subType="' + init(_cmd.subType) + '"></span>';
  tr += '</td>';
  tr += '<td>';
  tr += '<span><label class="checkbox-inline"><input type="checkbox" class="cmdAttr checkbox-inline" data-l1key="isVisible" checked/>{{Afficher}}</label></span> ';
  tr += '<span><label class="checkbox-inline"><input type="checkbox" class="cmdAttr checkbox-inline" data-l1key="isHistorized"/>{{Historiser}}</label></span> ';
  tr += '</td>';
  tr += '<td>';
  tr += '<span class="cmdAttr" data-l1key="htmlstate"></span>';
  tr += '</td>';
  tr += '<td>';
  if (is_numeric(_cmd.id)) {
    tr += '<a class="btn btn-default btn-xs cmdAction" data-action="configure"><i class="fas fa-cogs"></i></a> ';
    tr += '<a class="btn btn-default btn-xs cmdAction" data-action="test"><i class="fa fa-rss"></i> {{Tester}}</a>';
  }
  tr += '</td>';

  const newRow = document.createElement('tr');
  newRow.innerHTML = tr;
  newRow.addClass('cmd');
  newRow.setAttribute('data-cmd_id', init(_cmd.id));
  tableCmd.querySelector('tbody').appendChild(newRow);

  jeedom.eqLogic.buildSelectCmd({
    id: document.querySelector('.eqLogicAttr[data-l1key="id"]').jeeValue(),
    filter: { type: 'info' },
    error: function (error) {
      jeedomUtils.showAlert({ message: error.message, level: 'danger' });
    },
    success: function (result) {
      newRow.querySelector('.cmdAttr[data-l1key="value"]').insertAdjacentHTML('beforeend', result);
      newRow.setJeeValues(_cmd, '.cmdAttr');
      jeedom.cmd.changeType(newRow, init(_cmd.subType));
      newRow.querySelectorAll('.cmdAttr[data-l1key="type"], .cmdAttr[data-l1key="subType"]').forEach(function (selectEl) {
        selectEl.disabled = true;
      });
    }
  });
}

// Add Action (chargement asynchrone des options d'action)
//
function addAction(_action, _type) {
  if (!isset(_action)) {
    _action = {};
  }
  if (!isset(_action.options)) {
    _action.options = {};
  }

  let div = '<div class="' + _type + '">';
  div += '<div class="form-group">';
  div += '<label class="col-sm-1 control-label">{{Action}}</label>';
  div += '<div class="col-sm-3">';
  div += '<div class="input-group">';
  div += '<span class="input-group-btn">';
  div += '<a class="btn btn-default bt_removeAction roundedLeft" data-type="' + _type + '"><i class="fas fa-minus-circle"></i></a>';
  div += '</span>';
  div += '<input class="expressionAttr form-control cmdAction" data-l1key="cmd" data-type="' + _type + '" />';
  div += '<span class="input-group-btn">';
  div += '<a class="btn btn-default listCmdAction roundedRight" data-type="' + _type + '"><i class="fas fa-list-alt"></i></a>';
  div += '</span>';
  div += '</div>';
  div += '</div>';
  div += '<div class="col-sm-8 actionOptions"></div>';
  div += '</div>';
  div += '</div>';

  const container = document.getElementById('div_' + _type);
  container.insertAdjacentHTML('beforeend', div);

  const newRow = container.querySelectorAll('.' + _type).last();
  newRow.setJeeValues(_action, '.expressionAttr');

  const cmdValue = init(_action.cmd, '');
  if (cmdValue !== '') {
    jeedom.cmd.displayActionOption(cmdValue, _action.options, function (html) {
      const optionsContainer = newRow.querySelector('.actionOptions');
      if (optionsContainer) {
        optionsContainer.innerHTML = html;
        executeEmbeddedScripts(optionsContainer);
        optionsContainer.setJeeValues(_action, '.expressionAttr');
      }
    });
  }
}

// Add Equipment
//
function addEquipment(_equipment, _type) {
  if (!isset(_equipment)) {
    _equipment = {};
  }
  if (!isset(_equipment.options)) {
    _equipment.options = {};
  }

  if (!isset(_equipment.options.state)) _equipment.options.state = 'Inconnu';
  if (!isset(_equipment.options.calcul)) _equipment.options.calcul = '';
  if (!isset(_equipment.options.tolerance) || _equipment.options.tolerance === '') _equipment.options.tolerance = 1;
  if (!isset(_equipment.options.failcount)) _equipment.options.failcount = 0;

  let div = '<div class="' + _type + '">';
  div += '<div class="form-group">';
  div += '<div class="col-sm-3">';
  div += '<div class="input-group">';
  div += '<span class="input-group-btn">';
  div += '<a class="btn btn-default bt_removeEquipment roundedLeft" data-type="' + _type + '"><i class="fas fa-minus-circle"></i></a>';
  div += '</span>';
  div += '<input class="expressionAttr form-control" data-l1key="eqLogic" data-type="' + _type + '" placeholder="{{Equipement}}" />';
  div += '<span class="input-group-btn">';
  div += '<a class="btn btn-default listEquipment roundedRight" data-type="' + _type + '"><i class="fas fa-list-alt"></i></a>';
  div += '</span>';
  div += '</div>';
  div += '</div>';
  div += '<div class="col-sm-9 equipmentOptions">';
  div += '<input type="hidden" class="expressionAttr" data-l1key="options" data-l2key="state" />';
  div += '<input type="hidden" class="expressionAttr" data-l1key="options" data-l2key="calcul" />';
  div += '<input type="hidden" class="expressionAttr" data-l1key="options" data-l2key="failcount" />';
  div += '<label class="col-sm-1 control-label">{{Condition}}</label>';
  div += '<div class="col-sm-3">';
  div += '<input class="tooltips expressionAttr form-control input-sm" data-l1key="options" data-l2key="condition" placeholder="{{< 3600}}" title="{{Condition sur le délai en secondes}}">';
  div += '</div>';
  div += '<label class="col-sm-2 control-label">{{Tolérance}}</label>';
  div += '<div class="col-sm-2">';
  div += '<input type="number" min="1" max="99" class="tooltips expressionAttr form-control input-sm" data-l1key="options" data-l2key="tolerance" placeholder="1" title="{{Echecs consécutifs avant KO}}">';
  div += '</div>';
  div += '<label class="col-sm-1 control-label">{{Statut}}</label>';
  div += '<label class="col-sm-2 control-label gardien-calcul-label" style="text-align: left;"></label>';
  div += '<span class="col-sm-1 control-label gardien-status-icon" style="text-align: left;">' + getStatusIconHtml(_equipment.options.state, _equipment.options.failcount, _equipment.options.tolerance) + '</span>';
  div += '</div>';
  div += '</div>';
  div += '</div>';

  const container = document.getElementById('div_' + _type);
  container.insertAdjacentHTML('beforeend', div);

  const newRow = container.querySelectorAll('.' + _type).last();
  newRow.setJeeValues(_equipment, '.expressionAttr');

  const calculLabel = newRow.querySelector('.gardien-calcul-label');
  if (calculLabel) {
    calculLabel.textContent = String(_equipment.options.calcul);
  }
}

// Add Info (Valeur, Date de collecte ou Date de valeur)
//
function addInfo(_info, _type) {
  if (!isset(_info)) {
    _info = {};
  }
  if (!isset(_info.options)) {
    _info.options = {};
  }

  if (!isset(_info.options.state)) _info.options.state = 'Inconnu';
  if (!isset(_info.options.calcul)) _info.options.calcul = '';
  if (!isset(_info.options.tolerance) || _info.options.tolerance === '') _info.options.tolerance = 1;
  if (!isset(_info.options.failcount)) _info.options.failcount = 0;
  if (!isset(_info.options.mode) || _info.options.mode === '') {
    _info.options.mode = (_info.options.collectdate == 1) ? 'collectdate' : 'value';
  }

  let div = '<div class="' + _type + '">';
  div += '<div class="form-group">';
  div += '<div class="col-sm-3">';
  div += '<div class="input-group">';
  div += '<span class="input-group-btn">';
  div += '<a class="btn btn-default bt_removeInfo roundedLeft" data-type="' + _type + '"><i class="fas fa-minus-circle"></i></a>';
  div += '</span>';
  div += '<input class="expressionAttr form-control" data-l1key="cmd" data-type="' + _type + '" placeholder="{{Commande info}}" />';
  div += '<span class="input-group-btn">';
  div += '<a class="btn btn-default listCmdInfo roundedRight" data-type="' + _type + '"><i class="fas fa-list-alt"></i></a>';
  div += '</span>';
  div += '</div>';
  div += '</div>';
  div += '<div class="col-sm-9 infoOptions">';
  div += '<input type="hidden" class="expressionAttr" data-l1key="options" data-l2key="state" />';
  div += '<input type="hidden" class="expressionAttr" data-l1key="options" data-l2key="calcul" />';
  div += '<input type="hidden" class="expressionAttr" data-l1key="options" data-l2key="failcount" />';
  div += '<div class="col-sm-2">';
  div += '<select class="tooltips expressionAttr form-control input-sm" data-l1key="options" data-l2key="mode" title="{{Type de contrôle}}">';
  div += '<option value="value">{{Valeur}}</option>';
  div += '<option value="collectdate">{{Date de collecte}}</option>';
  div += '<option value="valuedate">{{Date de valeur}}</option>';
  div += '</select>';
  div += '</div>';
  div += '<div class="col-sm-3">';
  div += '<input class="tooltips expressionAttr form-control input-sm" data-l1key="options" data-l2key="condition" placeholder="{{== 1 ou < 3600}}" title="{{Condition}}">';
  div += '</div>';
  div += '<label class="col-sm-2 control-label">{{Tolérance}}</label>';
  div += '<div class="col-sm-2">';
  div += '<input type="number" min="1" max="99" class="tooltips expressionAttr form-control input-sm" data-l1key="options" data-l2key="tolerance" placeholder="1" title="{{Echecs consécutifs avant KO}}">';
  div += '</div>';
  div += '<label class="col-sm-2 control-label gardien-calcul-label" style="text-align: left;"></label>';
  div += '<span class="col-sm-1 control-label gardien-status-icon" style="text-align: left;">' + getStatusIconHtml(_info.options.state, _info.options.failcount, _info.options.tolerance) + '</span>';
  div += '</div>';
  div += '</div>';
  div += '</div>';

  const container = document.getElementById('div_' + _type);
  container.insertAdjacentHTML('beforeend', div);

  const newRow = container.querySelectorAll('.' + _type).last();
  newRow.setJeeValues(_info, '.expressionAttr');

  const calculLabel = newRow.querySelector('.gardien-calcul-label');
  if (calculLabel) {
    calculLabel.textContent = String(_info.options.calcul);
  }
}

// Add Ping (IP / hôte, timeout, condition latence optionnelle, tolérance)
//
function addPing(_ping, _type) {
  if (!isset(_ping)) {
    _ping = {};
  }
  if (!isset(_ping.options)) {
    _ping.options = {};
  }

  if (!isset(_ping.options.state)) _ping.options.state = 'Inconnu';
  if (!isset(_ping.options.calcul)) _ping.options.calcul = '';
  if (!isset(_ping.options.timeout) || _ping.options.timeout === '') _ping.options.timeout = 2;
  if (!isset(_ping.options.tolerance) || _ping.options.tolerance === '') _ping.options.tolerance = 1;
  if (!isset(_ping.options.failcount)) _ping.options.failcount = 0;

  let div = '<div class="' + _type + '">';
  div += '<div class="form-group">';
  div += '<div class="col-sm-2">';
  div += '<div class="input-group">';
  div += '<span class="input-group-btn">';
  div += '<a class="btn btn-default bt_removePing roundedLeft" data-type="' + _type + '"><i class="fas fa-minus-circle"></i></a>';
  div += '</span>';
  div += '<input class="expressionAttr form-control input-sm" data-l1key="name" data-type="' + _type + '" placeholder="{{Nom (optionnel)}}" />';
  div += '</div>';
  div += '</div>';
  div += '<div class="col-sm-2">';
  div += '<input class="tooltips expressionAttr form-control input-sm" data-l1key="host" data-type="' + _type + '" placeholder="{{IP ou hôte}}" title="{{Adresse IP ou nom de domaine}}" />';
  div += '</div>';
  div += '<div class="col-sm-8 pingOptions">';
  div += '<input type="hidden" class="expressionAttr" data-l1key="options" data-l2key="state" />';
  div += '<input type="hidden" class="expressionAttr" data-l1key="options" data-l2key="calcul" />';
  div += '<input type="hidden" class="expressionAttr" data-l1key="options" data-l2key="failcount" />';
  div += '<label class="col-sm-2 control-label">{{Timeout (s)}}</label>';
  div += '<div class="col-sm-1">';
  div += '<input type="number" min="1" max="10" class="tooltips expressionAttr form-control input-sm" data-l1key="options" data-l2key="timeout" placeholder="2" title="{{Timeout en secondes (1 à 10)}}">';
  div += '</div>';
  div += '<div class="col-sm-3">';
  div += '<input class="tooltips expressionAttr form-control input-sm" data-l1key="options" data-l2key="condition" placeholder="{{< 100 (ms, opt.)}}" title="{{Condition optionnelle sur la latence en ms}}">';
  div += '</div>';
  div += '<label class="col-sm-1 control-label">{{Tol.}}</label>';
  div += '<div class="col-sm-2">';
  div += '<input type="number" min="1" max="99" class="tooltips expressionAttr form-control input-sm" data-l1key="options" data-l2key="tolerance" placeholder="1" title="{{Echecs consécutifs avant KO}}">';
  div += '</div>';
  div += '<label class="col-sm-2 control-label gardien-calcul-label" style="text-align: left;"></label>';
  div += '<span class="col-sm-1 control-label gardien-status-icon" style="text-align: left;">' + getStatusIconHtml(_ping.options.state, _ping.options.failcount, _ping.options.tolerance) + '</span>';
  div += '</div>';
  div += '</div>';
  div += '</div>';

  const container = document.getElementById('div_' + _type);
  container.insertAdjacentHTML('beforeend', div);

  const newRow = container.querySelectorAll('.' + _type).last();
  newRow.setJeeValues(_ping, '.expressionAttr');

  const calculLabel = newRow.querySelector('.gardien-calcul-label');
  if (calculLabel) {
    const val = String(_ping.options.calcul);
    calculLabel.textContent = (val !== '' && !isNaN(Number(val))) ? (val + ' ms') : val;
  }
}

function saveEqLogic(_eqLogic) {
  if (!isset(_eqLogic.configuration)) {
    _eqLogic.configuration = {};
  }

  _eqLogic.configuration.actions_ko_conf = document.querySelectorAll('#div_actions_ko .actions_ko').getJeeValues('.expressionAttr');
  _eqLogic.configuration.actions_ok_conf = document.querySelectorAll('#div_actions_ok .actions_ok').getJeeValues('.expressionAttr');

  _eqLogic.configuration.equipements = document.querySelectorAll('#div_equipements .equipements').getJeeValues('.expressionAttr');
  _eqLogic.configuration.commandes = document.querySelectorAll('#div_commandes .commandes').getJeeValues('.expressionAttr');
  _eqLogic.configuration.pings = document.querySelectorAll('#div_pings .pings').getJeeValues('.expressionAttr');

  return _eqLogic;
}

function printEqLogic(_eqLogic) {
  document.getElementById('div_actions_ko').innerHTML = '';
  document.getElementById('div_actions_ok').innerHTML = '';
  document.getElementById('div_equipements').innerHTML = '';
  document.getElementById('div_commandes').innerHTML = '';
  document.getElementById('div_pings').innerHTML = '';

  if (isset(_eqLogic.configuration)) {
    if (Array.isArray(_eqLogic.configuration.actions_ko_conf)) {
      _eqLogic.configuration.actions_ko_conf.forEach(function (action) {
        addAction(action, 'actions_ko');
      });
    }
    if (Array.isArray(_eqLogic.configuration.actions_ok_conf)) {
      _eqLogic.configuration.actions_ok_conf.forEach(function (action) {
        addAction(action, 'actions_ok');
      });
    }
    if (Array.isArray(_eqLogic.configuration.equipements)) {
      _eqLogic.configuration.equipements.forEach(function (equipment) {
        addEquipment(equipment, 'equipements');
      });
    }
    if (Array.isArray(_eqLogic.configuration.commandes)) {
      _eqLogic.configuration.commandes.forEach(function (commande) {
        addInfo(commande, 'commandes');
      });
    }
    if (Array.isArray(_eqLogic.configuration.pings)) {
      _eqLogic.configuration.pings.forEach(function (ping) {
        addPing(ping, 'pings');
      });
    }
  }
}
