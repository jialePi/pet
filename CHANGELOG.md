# EcoPaw changes

[Open the app](https://pet-food-waste.jialepi-apps.workers.dev/) · [Deployment guide](docs/development/DEPLOYMENT.md) · [History](https://github.com/jialePi/pet/commits/main/)

## 2026-12-26

### Shopping and inventory

- Review recognized items before adding them. A receipt is saved as a single batch so that a failed save leaves no partial list.
- Improved quantity checks and corrected double counting in waste-prevention estimates.

### Local saves and streaks

- When saved data is damaged, changed in another tab or too large for the browser, EcoPaw offers recovery options. Download a copy of the current session before closing the tab. The app cannot import that copy yet.
- Moving the demo clock back and forward no longer grants the same streak twice or repeats a risk penalty. Older actions whose IDs were already lost cannot be reconstructed.

[Compare this build with the previous fork](https://github.com/jialePi/pet/compare/7c0fb2e779696a1ea8fed5ae6ab697a1eb15b3a1...be9519cf6114190070e44c8c39a13ca2164402d7)
