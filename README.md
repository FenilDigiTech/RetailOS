<p align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&color=0:a78bfa,100:ec4899&height=200&section=header&text=RetailOS&fontSize=48&fontColor=ffffff&fontAlignY=36&desc=Multi-Role%20Retail%20Management%20SaaS&descAlignY=58&descSize=16&animation=fadeIn" width="100%" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white" />
  <img src="https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white" />
  <img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=white" />
  <img src="https://img.shields.io/badge/RBAC-A78BFA?style=for-the-badge" />
  <img src="https://img.shields.io/badge/GitHub%20Pages-222222?style=for-the-badge&logo=githubpages&logoColor=white" />
</p>

<p align="center">
  <a href="https://fenildigitech.github.io/RetailOS/"><img src="https://img.shields.io/badge/%F0%9F%9A%80%20Live%20Demo-Open%20Website-a78bfa?style=for-the-badge" /></a>
  <a href="https://www.linkedin.com/in/fenilbp2301/"><img src="https://img.shields.io/badge/Built%20by-Fenil%20Patel-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white" /></a>
</p>

> **RetailOS** runs a shop with many branches and staff from one screen: fast billing, live stock, branch and worker management, role-based permissions and subscription plans. This repo is a fully working front-end demo — data lives in your browser (LocalStorage), so you can try every role instantly.

## ✨ Highlights

<table>
<tr><td width="50%" valign="top"><h3>🧾 POS Billing</h3>Search products, add to cart, GST, discount and printable invoice.</td><td width="50%" valign="top"><h3>🏬 Multi-Branch</h3>Create branches; every bill and stock count is per branch.</td></tr>
<tr><td width="50%" valign="top"><h3>👥 Workers</h3>Add cashiers and managers and assign them to branches.</td><td width="50%" valign="top"><h3>🛡️ Role Permissions</h3>Owner, Manager and Cashier see only what they're allowed to.</td></tr>
<tr><td width="50%" valign="top"><h3>📦 Inventory</h3>Products, prices and low-stock alerts per branch.</td><td width="50%" valign="top"><h3>💎 Subscriptions</h3>Starter, Growth and Enterprise plans with branch / staff limits.</td></tr>
</table>

## 🔑 Demo Logins

| Role | Email | Password | Can do |
|---|---|---|---|
| 👑 Owner | `owner@retailos.demo` | `owner123` | Everything — branches, staff, plans, reports |
| 🧑‍💼 Manager | `manager@retailos.demo` | `manager123` | Billing, inventory, reports for their branch |
| 🧾 Cashier | `cashier@retailos.demo` | `cashier123` | Billing only |

> Demo credentials only — data stays in your browser. Use **Reset demo** in Settings to start fresh.

## 🛡️ Permission Matrix

| Module | Owner | Manager | Cashier |
|---|:-:|:-:|:-:|
| Dashboard | ✅ | ✅ | ✅ |
| Billing (POS) | ✅ | ✅ | ✅ |
| Inventory | ✅ | ✅ | ❌ |
| Invoices & Reports | ✅ | ✅ | ❌ |
| Branches | ✅ | ❌ | ❌ |
| Workers | ✅ | ❌ | ❌ |
| Subscription | ✅ | ❌ | ❌ |

## 🚀 Run Locally

```bash
git clone https://github.com/FenilDigiTech/RetailOS.git
cd RetailOS
# just open index.html — no build step, no server
```

## 📁 Structure

```text
RetailOS/
├── index.html   # login + app shell
├── styles.css   # UI theme (light/dark aware)
└── app.js       # store, auth, RBAC, POS, inventory, branches, workers, plans
```

## 🗺️ Roadmap

- [ ] Node.js + PostgreSQL backend with JWT
- [ ] Barcode scanning at POS
- [ ] GST reports export (Excel / PDF)
- [ ] WhatsApp invoice sharing

---

<p align="center">
  <b>Made with ❤️ by <a href="https://github.com/FenilDigiTech">Fenil Patel</a></b><br/>
  <sub>Full-Stack Developer · AI Agents & Automation · Surat, India</sub><br/><br/>
  <a href="https://www.linkedin.com/in/fenilbp2301/"><img src="https://img.shields.io/badge/-LinkedIn-0A66C2?style=flat-square&logo=linkedin&logoColor=white" /></a>
  <a href="mailto:digitalfenilpatel@gmail.com"><img src="https://img.shields.io/badge/-Email-EA4335?style=flat-square&logo=gmail&logoColor=white" /></a>
  <a href="https://github.com/FenilDigiTech"><img src="https://img.shields.io/badge/-More%20Projects-181717?style=flat-square&logo=github&logoColor=white" /></a>
</p>
