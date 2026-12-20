<?php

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

require_once __DIR__ . '/../../../../core/php/core.inc.php';

class gardien extends eqLogic
{
    // Fonction exécutée toutes les minutes
    //
    public static function cron()
    {
        // Pour chacun des équipements actifs
        //
        foreach (self::byType('gardien', true) as $gardien) {
            $cronExpr = trim((string)$gardien->getConfiguration('cron_gardiennage'));
            if ($cronExpr !== '') {
                try {
                    $c = new Cron\CronExpression(checkAndFixCron($cronExpr), new Cron\FieldFactory());
                    if ($c->isDue()) {
                        $gardien->gardienner(false);
                    }
                } catch (Throwable $e) {
                    log::add('gardien', 'error', $gardien->getHumanName() . ' : ' . $e->getMessage());
                }
            }
        }
    }

    // Évalue une condition sur une valeur déjà calculée
    //
    private function evaluateCondition($value, $condition, $humanTarget, $isString = false)
    {
        if ($isString || !is_numeric($value)) {
            $valueExpr = '"' . str_replace(array('\\', '"'), array('\\\\', '\\"'), (string)$value) . '"';
        } else {
            $valueExpr = (string)$value;
        }

        // Résout uniquement les tags Jeedom présents dans la condition utilisateur, pas dans la valeur mesurée
        //
        $scenario = null;
        $resolvedCondition = scenarioExpression::setTags(jeedom::fromHumanReadable($condition), $scenario, true);
        $expression = $valueExpr . ' ' . $resolvedCondition;
        $result = evaluate($expression);

        if (!is_bool($result)) {
            log::add(
                'gardien',
                'error',
                $this->getHumanName() . __(' : Condition invalide pour ', __FILE__) . $humanTarget . ' (' . $condition . ')' . __(' - résultat non booléen : ', __FILE__) . var_export($result, true)
            );
            return false;
        }

        return $result;
    }

    // Met à jour le statut/calcul d'un contrôle et déclenche les actions lors d'un changement d'état
    //
    private function applyControlResult(array &$itemOptions, $state, $calcul, $humanTarget, &$bSave)
    {
        $oldState = $itemOptions['state'] ?? 'Inconnu';
        $oldReturn = $itemOptions['calcul'] ?? '';
        $itemOptions['calcul'] = $calcul;

        if ($oldState !== $state) {
            if ($state === 'KO') {
                $this->actionsKO($humanTarget, $calcul);
            } elseif ($oldState === 'KO') {
                $this->actionsOk($humanTarget, $oldReturn);
            }
            $itemOptions['state'] = $state;
            $bSave = true;
        }
    }

    // Fonction de gardiennage
    //
    public function gardienner($bForceSave = false)
    {
        $bSave = false;
        $nErreurs = 0;
        $nControles = 0;

        // Equipements
        //
        $equipements = $this->getConfiguration('equipements');
        if (is_array($equipements)) {
            foreach ($equipements as $i => $item) {
                $rawEqLogic = $item['eqLogic'] ?? '';
                if ($rawEqLogic === '') {
                    continue;
                }
                $eqLogic = eqLogic::byId(str_replace(array('eqLogic', '#'), '', $rawEqLogic));
                if (!is_object($eqLogic)) {
                    log::add('gardien', 'info', __('Equipement ', __FILE__) . $rawEqLogic . __(' inconnu', __FILE__));
                    continue;
                }

                $humanEqLogic = $eqLogic->getHumanName();
                if ($eqLogic->getIsEnable() == 0) {
                    log::add('gardien', 'debug', $this->getHumanName() . __(' : Equipement désactivé ignoré : ', __FILE__) . $humanEqLogic);
                    continue;
                }

                $options = (isset($item['options']) && is_array($item['options'])) ? $item['options'] : array();
                $condition = trim((string)($options['condition'] ?? ''));

                if ($condition === '') {
                    log::add('gardien', 'warning', $this->getHumanName() . __(' : Condition vide pour l\'équipement ', __FILE__) . $humanEqLogic);
                    continue;
                }

                $nControles++;

                $lastComm = $eqLogic->getStatus('lastCommunication');
                $lastCommTs = ($lastComm !== '' && $lastComm !== null) ? strtotime($lastComm) : false;

                if ($lastCommTs === false) {
                    log::add('gardien', 'warning', $this->getHumanName() . __(' : Aucune date de dernière communication pour ', __FILE__) . $humanEqLogic);
                    $calcul = 'N/A';
                    $state = 'KO';
                    $nErreurs++;
                } else {
                    $calcul = time() - $lastCommTs;
                    $isOk = $this->evaluateCondition($calcul, $condition, $humanEqLogic, false);
                    $state = $isOk ? 'OK' : 'KO';
                    if ($state === 'KO') {
                        $nErreurs++;
                    }
                }

                $equipements[$i]['options'] = $options;
                $this->applyControlResult($equipements[$i]['options'], $state, $calcul, $humanEqLogic, $bSave);
            }
            $this->setConfiguration('equipements', $equipements);
        }

        // Commandes
        //
        $commandes = $this->getConfiguration('commandes');
        if (is_array($commandes)) {
            foreach ($commandes as $i => $item) {
                $rawCmd = $item['cmd'] ?? '';
                if ($rawCmd === '') {
                    continue;
                }
                $cmd = cmd::byId(str_replace('#', '', $rawCmd));
                if (!is_object($cmd)) {
                    log::add('gardien', 'info', __('Commande ', __FILE__) . $rawCmd . __(' inconnue', __FILE__));
                    continue;
                }

                $humanCmd = $cmd->getHumanName();
                $parentEqLogic = $cmd->getEqLogic();
                if (is_object($parentEqLogic) && $parentEqLogic->getIsEnable() == 0) {
                    log::add('gardien', 'debug', $this->getHumanName() . __(' : Commande d\'un équipement désactivé ignorée : ', __FILE__) . $humanCmd);
                    continue;
                }

                $options = (isset($item['options']) && is_array($item['options'])) ? $item['options'] : array();
                $condition = trim((string)($options['condition'] ?? ''));

                if ($condition === '') {
                    log::add('gardien', 'warning', $this->getHumanName() . __(' : Condition vide pour la commande ', __FILE__) . $humanCmd);
                    continue;
                }

                $nControles++;

                $isCollectDate = !empty($options['collectdate']) && $options['collectdate'] == 1;

                if ($isCollectDate) {
                    $collectDate = $cmd->getCollectDate();
                    $collectTs = ($collectDate !== '' && $collectDate !== null) ? strtotime($collectDate) : false;

                    if ($collectTs === false) {
                        log::add('gardien', 'warning', $this->getHumanName() . __(' : Aucune date de collecte pour ', __FILE__) . $humanCmd);
                        $calcul = 'N/A';
                        $state = 'KO';
                        $nErreurs++;
                    } else {
                        $calcul = time() - $collectTs;
                        $isOk = $this->evaluateCondition($calcul, $condition, $humanCmd, false);
                        $state = $isOk ? 'OK' : 'KO';
                        if ($state === 'KO') {
                            $nErreurs++;
                        }
                    }
                } else {
                    $calcul = $cmd->execCmd();
                    if (is_bool($calcul)) {
                        $calcul = $calcul ? 1 : 0;
                    }
                    $isString = ($cmd->getSubType() === 'string');
                    $isOk = $this->evaluateCondition($calcul, $condition, $humanCmd, $isString);
                    $state = $isOk ? 'OK' : 'KO';
                    if ($state === 'KO') {
                        $nErreurs++;
                    }
                }

                $commandes[$i]['options'] = $options;
                $this->applyControlResult($commandes[$i]['options'], $state, $calcul, $humanCmd, $bSave);
            }
            $this->setConfiguration('commandes', $commandes);
        }

        if ($bSave || $bForceSave) {
            $this->save(true);
        }

        $this->checkAndUpdateCmd('nErrors', $nErreurs);
        $this->checkAndUpdateCmd('nControls', $nControles);
    }

    // Exécution factorisée des actions configurées (KO ou OK)
    //
    private function executeActions($configKey, $humanTarget, $returnValue = '')
    {
        $actions = $this->getConfiguration($configKey);
        if (!is_array($actions)) {
            return;
        }

        $cleanObject = str_replace('#', '', (string)$humanTarget);
        $cleanReturn = str_replace('#', '', (string)$returnValue);
        $replacements = array(
            '#equipment#' => $this->getName(),
            '#object#' => $cleanObject,
            '#return#' => $cleanReturn,
        );

        foreach ($actions as $action) {
            if (empty($action['cmd'])) {
                continue;
            }
            try {
                $cmd = cmd::byId(str_replace('#', '', $action['cmd']));
                if (!is_object($cmd)) {
                    continue;
                }
                $options = (isset($action['options']) && is_array($action['options'])) ? $action['options'] : array();
                if (isset($options['title'])) {
                    $options['title'] = strtr(trim((string)$options['title']), $replacements);
                }
                if (isset($options['message'])) {
                    $options['message'] = strtr(trim((string)$options['message']), $replacements);
                }
                scenarioExpression::createAndExec('action', $action['cmd'], $options);
            } catch (Throwable $e) {
                log::add(
                    'gardien',
                    'error',
                    $this->getHumanName() . __(' : Erreur lors de l\'exécution de ', __FILE__) . $action['cmd'] . __('. Détails : ', __FILE__) . $e->getMessage()
                );
            }
        }
    }

    // On exécute les actions KO
    //
    public function actionsKO($humanEqLogic, $returnValue = '')
    {
        $this->executeActions('actions_ko_conf', $humanEqLogic, $returnValue);
    }

    // On exécute les actions OK
    //
    public function actionsOk($humanEqLogic, $oldReturn = '')
    {
        $this->executeActions('actions_ok_conf', $humanEqLogic, $oldReturn);
    }

    public function rafraichir()
    {
        $this->gardienner(true);
    }

    // Fonction exécutée automatiquement après la sauvegarde (création ou mise à jour) de l'équipement
    //
    public function postSave()
    {
        $refresh = $this->getCmd(null, 'refresh');
        if (!is_object($refresh)) {
            $refresh = new gardienCmd();
            $refresh->setName(__('Rafraichir', __FILE__));
            $refresh->setEqLogic_id($this->getId());
            $refresh->setLogicalId('refresh');
            $refresh->setType('action');
            $refresh->setSubType('other');
            $refresh->save();
        }

        $nControles = $this->getCmd(null, 'nControls');
        if (!is_object($nControles)) {
            $nControles = new gardienCmd();
            $nControles->setName(__('Controles', __FILE__));
            $nControles->setIsVisible(1);
            $nControles->setIsHistorized(0);
            $nControles->setEqLogic_id($this->getId());
            $nControles->setType('info');
            $nControles->setSubType('numeric');
            $nControles->setLogicalId('nControls');
            $nControles->save();
        }

        $nErreurs = $this->getCmd(null, 'nErrors');
        if (!is_object($nErreurs)) {
            $nErreurs = new gardienCmd();
            $nErreurs->setName(__('Erreurs', __FILE__));
            $nErreurs->setIsVisible(1);
            $nErreurs->setIsHistorized(0);
            $nErreurs->setEqLogic_id($this->getId());
            $nErreurs->setType('info');
            $nErreurs->setSubType('numeric');
            $nErreurs->setLogicalId('nErrors');
            $nErreurs->save();
        }
    }

    // Permet de modifier l'affichage du widget (template dashboard unique avec traduction)
    //
    public function toHtml($_version = 'dashboard')
    {
        $isWidgetPlugin = $this->getConfiguration('isWidgetPlugin');

        if (!$isWidgetPlugin) {
            return parent::toHtml($_version);
        }

        $replace = $this->preToHtml($_version);
        if (!is_array($replace)) {
            return $replace;
        }

        $refreshCmd = $this->getCmd(null, 'refresh');
        $replace['#idRefresh#'] = is_object($refreshCmd) ? $refreshCmd->getId() : '';

        $errorsCmd = $this->getCmd(null, 'nErrors');
        if (is_object($errorsCmd)) {
            $valErrors = $errorsCmd->execCmd();
            $replace['#nErrors#'] = ($valErrors === '' || $valErrors === null) ? 0 : $valErrors;
            $replace['#idnErrors#'] = $errorsCmd->getId();
        } else {
            $replace['#nErrors#'] = 0;
            $replace['#idnErrors#'] = '';
        }

        $controlsCmd = $this->getCmd(null, 'nControls');
        if (is_object($controlsCmd)) {
            $valControls = $controlsCmd->execCmd();
            $replace['#nControls#'] = ($valControls === '' || $valControls === null) ? 0 : $valControls;
            $replace['#idnControls#'] = $controlsCmd->getId();
        } else {
            $replace['#nControls#'] = 0;
            $replace['#idnControls#'] = '';
        }

        $template = translate::exec(
            getTemplate('core', 'dashboard', 'gardien_display', 'gardien'),
            'plugins/gardien/core/template/dashboard/gardien_display.html'
        );

        return $this->postToHtml($_version, template_replace($replace, $template));
    }
}

class gardienCmd extends cmd
{
    // Exécution d'une commande
    //
    public function execute($_options = array())
    {
        $eqlogic = $this->getEqLogic();
        if (is_object($eqlogic) && $this->getLogicalId() === 'refresh') {
            $eqlogic->rafraichir();
        }
    }
}
