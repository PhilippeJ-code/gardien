# Plugin gardien pour Jeedom

Ce plugin permet de surveiller des équipements et des commandes :

- Contrôle de la date de dernière communication pour l'équipement.
- Contrôle de la date de dernière collecte ou de la valeur pour la commande.

## 1. Configuration du plugin

Rien de particulier dans la configuration de ce plugin. Le cron à la minute est indispensable pour le bon fonctionnement du plugin.

## 2. Onglet "Horaire"

Cet onglet permet de choisir un cron pour la surveillance des équipements.

## 3. Onglet "Surveillance"

Cet onglet permet de choisir les équipements et les commandes à surveiller. On retrouve dans cet onglet le statut de la surveillance et la valeur calculée lors du changement de statut de la surveillance.
Pour des raisons de performance cette valeur de statut n'est mémorisée qu'au changement d'état du contrôle ; la commande Refresh permet de forcer la mémorisation.

### 3.1 Choix d'un équipement

On choisit un équipement pour lequel la date de dernière communication sera surveillée. On ajoute une condition, par exemple `< 3600`, pour indiquer que la différence entre la date/heure actuelle et la date de dernière communication doit être inférieure à 3600 secondes.

### 3.2 Choix d'une commande

On choisit une commande pour laquelle la date de dernière collecte ou la valeur sera surveillée. On coche "Date de collecte" pour la surveiller ; sinon ce sera la valeur de la commande qui sera surveillée. On ajoute une condition, par exemple `< 3600` pour indiquer que la différence entre la date/heure actuelle et la date de dernière collecte doit être inférieure à 3600 secondes (Date de collecte cochée) ou `> 17` pour indiquer que la valeur de la commande doit être supérieure à 17 (Date de collecte non cochée).

## 4. Onglet "Actions"

Cet onglet permet de choisir les actions qui seront effectuées lors d'un changement d'état de la surveillance :

- **Actions si erreur (KO)** : exécutées lorsqu'un contrôle passe en état `KO`.
- **Actions si retour à la normale (KO → OK)** : exécutées lorsqu'un contrôle passe de `KO` à `OK`.

### Tags utilisables dans le titre et le message des actions

- `#equipment#` : nom de l'équipement `gardien`.
- `#object#` : nom de l'équipement ou de la commande surveillée.
- `#return#` : valeur calculée (valeur en anomalie lors d'un passage en `KO`, ou dernière valeur mémorisée lors du retour en `OK`).
