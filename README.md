# ☕ Chai Tapri Tycoon

Ek idle tycoon game: chhoti chai ki tapri se shuru karke chai chain ke maalik bano.

## Features
- Tap karke chai becho, coins kamao
- **Upgrades:** Kettle, Doodh, Masala, Kulhad (har cup ki kamai badhate hain)
- **Staff:** Chotu se lekar Online Order App tak (auto income)
- **5 Stages:** Tapri → Dhaba → Cafe → Premium Lounge → Chai Chain
- **Franchise (prestige):** Siwan → Patna → Lucknow → Delhi → Mumbai → Dubai → London, har baar +50% permanent bonus
- **Offline kamai:** game band ho tab bhi 2 ghante tak kamai
- **Rewarded ad placeholder:** 60 sec ke liye 2x kamai
- Progress auto-save (localStorage)

## Chalana
Koi build step nahi hai. `index.html` browser mein kholo, ya Vercel pe deploy karo (framework: "Other").

## Aage kya
1. AdMob rewarded ads lagana (`watchAd()` function in `game.js`)
2. Capacitor se Android app banana
3. Sound effects aur behtar artwork
4. Daily reward aur achievements

---

# 🎮 Chai Tapri 3D (`sim3d/`)

3D simulator: tapri ke peeche khade hoke chai banao aur grahakon ko serve karo.

- Order ke hisaab se **Paani, Doodh, Patti, Cheeni, Masala** daalo, **Ubaalo**, jalne se pehle **Cup Bharo**, phir **Serve**
- 3 tarah ki chai: Chai (₹10), Bina Cheeni (₹10), Masala Chai (₹20, upgrade se unlock)
- Jaldi serve = zyada tip; der ki to grahak naraz hoke chala jaata hai
- Subah se raat tak ka din (aasmaan ka rang badalta hai, raat mein bulb jalta hai)
- Din ke ant mein 6 upgrades: Bada Patila, Masala Dabba, Gas Chulha, Bench, Kulhad, Radio
- Progress auto-save

**Code badalna:** `sim3d/src/main.js` edit karo, phir `npm install && npm run build:3d` chalao. Isse `sim3d/game3d.js` (three.js ke saath ek file) dobara ban jaayega.

**APK:** `main` pe push karte hi GitHub Actions dono APK banata hai aur [Releases](../../releases/tag/latest) mein daal deta hai.
