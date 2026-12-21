# Plugin gardien pour Jeedom

Ce plugin permet de surveiller des équipements, des commandes et des hôtes réseau :

- Contrôle de la date de dernière communication pour un équipement.
- Contrôle de la valeur, de la date de dernière collecte (`collectDate`) ou de la date de dernier changement de valeur (`valueDate`) pour une commande.
- Contrôle de la joignabilité réseau (Ping ICMP) et optionnellement de la latence en millisecondes pour une adresse IP ou un nom d'hôte.
- Gestion d'un compteur de tolérance (nombre d'échecs consécutifs avant passage en `KO`) pour éviter les fausses alertes.

## 1. Configuration du plugin

Rien de particulier dans la configuration de ce plugin. Le cron à la minute est indispensable pour le bon fonctionnement du plugin.

## 2. Onglet "Horaire"

Cet onglet permet de choisir un cron pour la surveillance des équipements.

## 3. Onglet "Surveillance"

Cet onglet permet de choisir les équipements, commandes et hôtes ping à surveiller. On y retrouve le statut de chaque surveillance et la valeur calculée lors du dernier changement d'état.
Pour des raisons de performance cette valeur n'est mémorisée qu'au changement d'état (ou lors de l'incrémentation du compteur de tolérance) ; la commande `Rafraichir` permet de forcer la mémorisation.

Le paramètre **Tolérance** (par défaut `1`) indique combien d'échecs consécutifs sont nécessaires avant de passer le contrôle à `KO` et de déclencher les actions d'erreur. Tant que le compteur d'échecs est inférieur à la tolérance, une icône orange indique l'état intermédiaire.

### 3.1 Choix d'un équipement

On choisit un équipement pour lequel la date de dernière communication sera surveillée. On ajoute une condition, par exemple `< 3600`, pour indiquer que la différence entre la date/heure actuelle et la date de dernière communication doit être inférieure à 3600 secondes.

### 3.2 Choix d'une commande

On choisit une commande info et le mode de contrôle :

- **Valeur** : teste la valeur actuelle de la commande (ex. `> 17` ou `== 1`).
- **Date de collecte** (`collectDate`) : teste le délai en secondes depuis la dernière collecte (ex. `< 3600`).
- **Date de valeur** (`valueDate`) : teste le délai en secondes depuis le dernier changement réel de valeur (ex. `< 86400`), utile pour détecter une sonde figée.

### 3.3 Pings réseau

On renseigne un nom (optionnel), une adresse IP (IPv4 ou IPv6) ou un nom d'hôte, un timeout (1 à 10 secondes, par défaut `2`), ainsi qu'une condition optionnelle sur la latence en millisecondes (ex. `< 100`). Si la condition est laissée vide, le contrôle est `OK` dès que l'hôte répond au ping.

## 4. Onglet "Actions"

Cet onglet permet de choisir les actions qui seront effectuées lors d'un changement d'état de la surveillance :

- **Actions si erreur (KO)** : exécutées lorsqu'un contrôle passe en état `KO` (après dépassement de la tolérance).
- **Actions si retour à la normale (KO → OK)** : exécutées lorsqu'un contrôle passe de `KO` à `OK`.

### Tags utilisables dans le titre et le message des actions

- `#equipment#` : nom de l'équipement `gardien`.
- `#object#` : nom de l'équipement, de la commande ou de l'hôte ping surveillé.
- `#return#` : valeur calculée (valeur en anomalie lors d'un passage en `KO`, ou dernière valeur mémorisée lors du retour en `OK`).
