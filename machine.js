class VendingMachine {
  // Private fields
  #balance = 0;
  #inventory = new Map(); // key -> { price: number, qty: number }
  #password;

  constructor(initialItems = [], password) {
    if (!password) throw new Error("Password is required for admin actions.");
    this.#password = String(password);

    // initialItems: [{ key: 'Soda', price: 1.25, qty: 10 }, ...]
    for (const it of initialItems) {
      this.#inventory.set(it.key, { price: Number(it.price), qty: Number(it.qty) });
    }
  }

  // ---- Public user methods ----

  // Deposit money into the machine
  deposit(amount) {
    amount = Number(amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error("Deposit amount must be a positive number.");
    }
    this.#balance += amount;
    return this.#balance;
  }

  // Get the current inserted balance (non-admin view)
  getBalance() {
    // returns a copy (number) but not admin-only withdrawal
    return this.#balance;
  }

  // Purchase an item (returns change object or throws on failure)
  purchase(key, qty = 1) {
    qty = Number(qty);
    if (!this.#inventory.has(key)) {
      throw new Error(`Item "${key}" not found.`);
    }
    if (!Number.isInteger(qty) || qty <= 0) {
      throw new Error("Quantity must be a positive integer.");
    }

    const item = this.#inventory.get(key);
    if (item.qty < qty) {
      throw new Error(`Insufficient stock for "${key}". Available: ${item.qty}.`);
    }

    const totalPrice = item.price * qty;
    if (this.#balance < totalPrice) {
      throw new Error(`Insufficient funds. Need ${totalPrice.toFixed(2)}, have ${this.#balance.toFixed(2)}.`);
    }

    // Process purchase
    item.qty -= qty;
    this.#inventory.set(key, item);
    this.#balance -= totalPrice;

    // Return a result summarizing the transaction (including any remaining balance)
    return {
      purchased: { key, qty, unitPrice: item.price, totalPrice: Number(totalPrice.toFixed(2)) },
      remainingBalance: Number(this.#balance.toFixed(2))
    };
  }

  // Get a simple public view of items (no prices) — useful for normal users
  listItems() {
    const list = [];
    for (const [key, { qty }] of this.#inventory.entries()) {
      list.push({ key, qty });
    }
    return list;
  }

  // ---- Admin (password-protected) methods ----
  #checkPassword(password) {
    return String(password) === this.#password;
  }

  // View full inventory including prices and quantities (admin only)
  viewInventory(password) {
    if (!this.#checkPassword(password)) throw new Error("Invalid admin password.");
    const out = [];
    for (const [key, { price, qty }] of this.#inventory.entries()) {
      out.push({ key, price: Number(price.toFixed(2)), qty });
    }
    return out;
  }

  // Add a new item or restock existing item (admin only)
  restock(key, qty = 1, price = null, password) {
    if (!this.#checkPassword(password)) throw new Error("Invalid admin password.");
    qty = Number(qty);
    if (!Number.isInteger(qty) || qty <= 0) throw new Error("Quantity must be a positive integer.");

    if (this.#inventory.has(key)) {
      const item = this.#inventory.get(key);
      item.qty += qty;
      // Optionally update price if provided
      if (price !== null) item.price = Number(price);
      this.#inventory.set(key, item);
    } else {
      if (price === null) throw new Error("New items require a price.");
      this.#inventory.set(key, { price: Number(price), qty });
    }
    return this.viewInventory(password);
  }

  // Withdraw machine balance (admin only) — empties the machine balance and returns the amount
  withdraw(password) {
    if (!this.#checkPassword(password)) throw new Error("Invalid admin password.");
    const amount = Number(this.#balance.toFixed(2));
    this.#balance = 0;
    return amount;
  }

  // Change admin password (admin only)
  changePassword(oldPassword, newPassword) {
    if (!this.#checkPassword(oldPassword)) throw new Error("Invalid admin password.");
    if (!newPassword) throw new Error("New password must be provided.");
    this.#password = String(newPassword);
    return true;
  }
}
