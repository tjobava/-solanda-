const http = require("http");
const fs = require("fs");
const path = require("path");
const { URL } = require("url");

const PORT = Number(process.env.PORT || 3000);
const publicDir = path.join(__dirname, "public");

const now = new Date();
const today = now.toISOString().split("T")[0];
const dayMs = 24 * 60 * 60 * 1000;

const categoryEmoji = {
  restaurant: "🍜",
  gym: "💪",
  salon: "💇",
  theater: "🎬",
  market: "🛒",
  shop: "🛍️"
};

const walletCatalog = {
  "9xHuaF...k7Rp": "solana",
  "0x7aB3...F2e1": "ethereum",
  "HsKp2...3mQa": "solana"
};

function isoDaysFromNow(days) {
  return new Date(Date.now() + days * dayMs).toISOString().split("T")[0];
}

const state = {
  user: {
    id: 1,
    username: "Tornike",
    role: "customer",
    walletAddress: "9xHuaF...k7Rp",
    pandaLevel: 2,
    pandaMood: "happy",
    tokens: 240,
    lastCareDate: today,
    careTasksToday: ["feed", "play", "groom"]
  },
  transactions: [
    {
      id: "tx-1",
      category: "restaurant",
      merchantName: "GreenLeaf Cafe",
      amount: 1899,
      description: "Lunch bowl and tea",
      date: isoDaysFromNow(-6)
    },
    {
      id: "tx-2",
      category: "gym",
      merchantName: "CoreFit Studio",
      amount: 3200,
      description: "Monthly class pass",
      date: isoDaysFromNow(-5)
    },
    {
      id: "tx-3",
      category: "market",
      merchantName: "Sol Market",
      amount: 2745,
      description: "Weekly groceries",
      date: isoDaysFromNow(-4)
    },
    {
      id: "tx-4",
      category: "theater",
      merchantName: "AMC Cinemas",
      amount: 2400,
      description: "Movie night",
      date: isoDaysFromNow(-3)
    },
    {
      id: "tx-5",
      category: "shop",
      merchantName: "NikeRun",
      amount: 5600,
      description: "Running shorts",
      date: isoDaysFromNow(-2)
    },
    {
      id: "tx-6",
      category: "salon",
      merchantName: "Velvet Glow",
      amount: 4100,
      description: "Hair and care",
      date: isoDaysFromNow(-1)
    }
  ],
  offers: [
    {
      id: "offer-1",
      merchantName: "GreenLeaf Cafe",
      title: "20% off your meal",
      description: "Healthy bowls, smoothies, and tea for crypto spenders.",
      category: "restaurant",
      discount: 20,
      tokenCost: 30,
      expiresAt: isoDaysFromNow(8),
      boosted: true,
      active: true,
      owner: "merchant"
    },
    {
      id: "offer-2",
      merchantName: "CoreFit Studio",
      title: "Free class upgrade",
      description: "Upgrade any training session to premium coaching.",
      category: "gym",
      discount: 25,
      tokenCost: 45,
      expiresAt: isoDaysFromNow(12),
      boosted: true,
      active: true,
      owner: "merchant"
    },
    {
      id: "offer-3",
      merchantName: "Velvet Glow",
      title: "15% off salon package",
      description: "Hair, trim, and glow-up bundle.",
      category: "salon",
      discount: 15,
      tokenCost: 25,
      expiresAt: isoDaysFromNow(6),
      boosted: false,
      active: true,
      owner: "merchant"
    },
    {
      id: "offer-4",
      merchantName: "AMC Cinemas",
      title: "Buy 1 get 1 tickets",
      description: "Redeem for a movie night with a friend.",
      category: "theater",
      discount: 50,
      tokenCost: 40,
      expiresAt: isoDaysFromNow(10),
      boosted: false,
      active: true,
      owner: "merchant"
    }
  ],
  offerCounter: 5,
  transactionCounter: 7
};

function json(res, status, payload) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload));
}

function notFound(res) {
  json(res, 404, { message: "Not found" });
}

function badRequest(res, message) {
  json(res, 400, { message });
}

function getMimeType(filePath) {
  switch (path.extname(filePath).toLowerCase()) {
    case ".html":
      return "text/html; charset=utf-8";
    case ".js":
      return "text/javascript; charset=utf-8";
    case ".css":
      return "text/css; charset=utf-8";
    case ".png":
      return "image/png";
    case ".jpg":
    case ".jpeg":
      return "image/jpeg";
    case ".svg":
      return "image/svg+xml";
    case ".json":
      return "application/json; charset=utf-8";
    default:
      return "application/octet-stream";
  }
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 1_000_000) {
        reject(new Error("Payload too large"));
      }
    });
    req.on("end", () => {
      if (!body) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(body));
      } catch {
        reject(new Error("Invalid JSON"));
      }
    });
    req.on("error", reject);
  });
}

function sortTransactions() {
  state.transactions.sort((a, b) => {
    if (a.date === b.date) {
      return a.id < b.id ? 1 : -1;
    }
    return a.date < b.date ? 1 : -1;
  });
}

function ensureCareWindow() {
  if (state.user.lastCareDate !== today) {
    state.user.lastCareDate = today;
    state.user.careTasksToday = [];
  }
}

function computeMood() {
  ensureCareWindow();
  const completed = state.user.careTasksToday.length;
  if (completed >= 6) {
    return "excited";
  }
  if (completed >= 4) {
    return "happy";
  }
  if (completed >= 2) {
    return "content";
  }
  return "hungry";
}

function updatePandaProgress() {
  const totalSpent = state.transactions.reduce((sum, tx) => sum + tx.amount, 0);
  if (totalSpent >= 100000) {
    state.user.pandaLevel = 4;
  } else if (totalSpent >= 50000) {
    state.user.pandaLevel = 3;
  } else if (totalSpent >= 20000) {
    state.user.pandaLevel = 2;
  } else {
    state.user.pandaLevel = 1;
  }
  state.user.pandaMood = computeMood();
}

function computeStats() {
  const byCategory = {};
  const byDay = {};

  for (const tx of state.transactions) {
    byCategory[tx.category] = (byCategory[tx.category] || 0) + tx.amount;
    byDay[tx.date] = (byDay[tx.date] || 0) + tx.amount;
  }

  return {
    total: state.transactions.reduce((sum, tx) => sum + tx.amount, 0),
    count: state.transactions.length,
    byCategory,
    byDay
  };
}

function computeAdminStats() {
  const stats = computeStats();
  return {
    userCount: 1284,
    transactionCount: state.transactions.length,
    offerCount: state.offers.filter((offer) => offer.active).length,
    totalVolume: stats.total,
    byCategory: stats.byCategory
  };
}

function sanitizePathname(pathname) {
  const normalized = path.normalize(pathname).replace(/^(\.\.[/\\])+/, "");
  return path.join(publicDir, normalized);
}

function serveFile(res, filePath) {
  fs.readFile(filePath, (error, data) => {
    if (error) {
      notFound(res);
      return;
    }
    res.writeHead(200, { "Content-Type": getMimeType(filePath) });
    res.end(data);
  });
}

async function handleApi(req, res, pathname) {
  try {
    if (req.method === "GET" && pathname === "/api/user") {
      updatePandaProgress();
      return json(res, 200, state.user);
    }

    if (req.method === "POST" && pathname === "/api/user/connect-wallet") {
      const body = await readBody(req);
      if (!body.walletAddress) {
        return badRequest(res, "walletAddress is required");
      }
      state.user.walletAddress = body.walletAddress;
      updatePandaProgress();
      return json(res, 200, state.user);
    }

    if (req.method === "POST" && pathname === "/api/user/switch-role") {
      const body = await readBody(req);
      if (!["customer", "merchant", "admin"].includes(body.role)) {
        return badRequest(res, "Invalid role");
      }
      state.user.role = body.role;
      return json(res, 200, state.user);
    }

    if (req.method === "GET" && pathname === "/api/transactions") {
      sortTransactions();
      return json(res, 200, state.transactions);
    }

    if (req.method === "POST" && pathname === "/api/transactions") {
      const body = await readBody(req);
      if (!body.category || !body.merchantName || typeof body.amount !== "number") {
        return badRequest(res, "category, merchantName, and amount are required");
      }

      const transaction = {
        id: `tx-${state.transactionCounter++}`,
        category: body.category,
        merchantName: body.merchantName,
        amount: body.amount,
        description: body.description || body.date || "",
        date: body.date || today
      };

      state.transactions.unshift(transaction);
      updatePandaProgress();
      return json(res, 200, transaction);
    }

    if (req.method === "GET" && pathname === "/api/stats") {
      return json(res, 200, computeStats());
    }

    if (req.method === "POST" && pathname === "/api/panda/care") {
      const body = await readBody(req);
      const task = body.task;
      const supportedTasks = ["feed", "play", "groom", "nap", "exercise", "meditate", "snack", "spa"];

      if (!supportedTasks.includes(task)) {
        return badRequest(res, "Unknown care task");
      }

      ensureCareWindow();
      if (state.user.tokens < 10) {
        return badRequest(res, "Not enough tokens");
      }

      state.user.tokens -= 10;
      if (!state.user.careTasksToday.includes(task)) {
        state.user.careTasksToday.push(task);
      }
      state.user.pandaMood =
        task === "nap" ? "sleepy" :
        task === "exercise" ? "excited" :
        task === "feed" || task === "snack" ? "happy" :
        "content";
      updatePandaProgress();
      return json(res, 200, state.user);
    }

    if (req.method === "GET" && pathname === "/api/offers") {
      return json(res, 200, state.offers.filter((offer) => offer.active));
    }

    if (req.method === "GET" && pathname === "/api/offers/merchant") {
      return json(res, 200, state.offers.filter((offer) => offer.owner === "merchant"));
    }

    if (req.method === "POST" && pathname === "/api/offers") {
      const body = await readBody(req);
      if (!body.title || !body.category || !body.discount || !body.expiresAt) {
        return badRequest(res, "Missing required offer fields");
      }
      const offer = {
        id: `offer-${state.offerCounter++}`,
        merchantName: body.merchantName || "GreenLeaf Cafe",
        title: body.title,
        description: body.description || "",
        category: body.category,
        discount: Number(body.discount),
        tokenCost: Number(body.tokenCost || 0),
        expiresAt: body.expiresAt,
        boosted: false,
        active: true,
        owner: "merchant"
      };
      state.offers.unshift(offer);
      return json(res, 200, offer);
    }

    const boostMatch = pathname.match(/^\/api\/offers\/([^/]+)\/boost$/);
    if (req.method === "PUT" && boostMatch) {
      const offer = state.offers.find((entry) => entry.id === boostMatch[1]);
      if (!offer) {
        return notFound(res);
      }
      if (state.user.tokens < 25) {
        return badRequest(res, "You need 25 tokens to boost this offer.");
      }
      state.user.tokens -= 25;
      offer.boosted = true;
      return json(res, 200, offer);
    }

    const redeemMatch = pathname.match(/^\/api\/offers\/([^/]+)\/redeem$/);
    if (req.method === "POST" && redeemMatch) {
      const offer = state.offers.find((entry) => entry.id === redeemMatch[1] && entry.active);
      if (!offer) {
        return notFound(res);
      }
      if (state.user.tokens < offer.tokenCost) {
        return badRequest(res, "Not enough tokens.");
      }
      state.user.tokens -= offer.tokenCost;
      state.user.pandaMood = {
        restaurant: "happy",
        gym: "excited",
        salon: "content",
        theater: "happy",
        market: "content",
        shop: "excited"
      }[offer.category] || "happy";
      return json(res, 200, state.user);
    }

    const deleteMatch = pathname.match(/^\/api\/offers\/([^/]+)$/);
    if (req.method === "DELETE" && deleteMatch) {
      const index = state.offers.findIndex((entry) => entry.id === deleteMatch[1]);
      if (index === -1) {
        return notFound(res);
      }
      const [removed] = state.offers.splice(index, 1);
      return json(res, 200, removed);
    }

    if (req.method === "GET" && pathname === "/api/admin/stats") {
      return json(res, 200, computeAdminStats());
    }

    if (req.method === "POST" && pathname === "/api/tokens/purchase") {
      const body = await readBody(req);
      const amount = Number(body.amount || 0);
      if (!amount) {
        return badRequest(res, "amount is required");
      }
      state.user.tokens += amount;
      return json(res, 200, state.user);
    }

    if (req.method === "POST" && pathname === "/api/wallet/sync") {
      if (!state.user.walletAddress) {
        return badRequest(res, "Connect a wallet first");
      }

      const existingToday = state.transactions.filter((tx) => tx.date === today).length;
      if (existingToday >= 3) {
        return json(res, 200, {
          imported: 0,
          chain: walletCatalog[state.user.walletAddress] || "solana",
          simulated: true
        });
      }

      const imported = [
        {
          category: "restaurant",
          merchantName: "Satoshi Sushi",
          amount: 2199,
          description: "Wallet sync import",
          date: today
        },
        {
          category: "market",
          merchantName: "Daily Basket",
          amount: 1890,
          description: "Wallet sync import",
          date: today
        }
      ];

      for (const entry of imported) {
        state.transactions.unshift({
          id: `tx-${state.transactionCounter++}`,
          ...entry
        });
      }
      updatePandaProgress();
      return json(res, 200, {
        imported: imported.length,
        chain: walletCatalog[state.user.walletAddress] || "solana",
        simulated: true
      });
    }

    return notFound(res);
  } catch (error) {
    return badRequest(res, error.message || "Request failed");
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const pathname = decodeURIComponent(url.pathname);

  if (pathname.startsWith("/api/")) {
    return handleApi(req, res, pathname);
  }

  const assetPath = sanitizePathname(pathname === "/" ? "/index.html" : pathname);
  if (assetPath.startsWith(publicDir) && fs.existsSync(assetPath) && fs.statSync(assetPath).isFile()) {
    return serveFile(res, assetPath);
  }

  return serveFile(res, path.join(publicDir, "index.html"));
});

server.listen(PORT, () => {
  console.log(`PandaPet clone running at http://localhost:${PORT}`);
});
