import express from "express";
import crypto from "crypto";

const app = express();

app.use(express.json());

class Block {
  constructor(index, timestamp, transactions, previousHash = "") {
    this.index = index;
    this.timestamp = timestamp;
    this.transactions = transactions;
    this.previousHash = previousHash;
    this.hash = this.calculateHash();
  }

  calculateHash() {
    return crypto
      .createHash("sha256")
      .update(
        JSON.stringify({
          index: this.index,
          timestamp: this.timestamp,
          transactions: this.transactions,
          previousHash: this.previousHash,
        }),
      )
      .digest("hex");
  }
}

// Blockchain class
class Blockchain {
  constructor() {
    this.chain = [this.createGenesisBlock()];
    this.pendingTransactions = [];
  }

  // Create the first block
  createGenesisBlock() {
    return new Block(
      0,
      new Date().toISOString(),
      [{ message: "Genesis Block" }],
      "0",
    );
  }

  // Get the latest block
  getLatestBlock() {
    return this.chain[this.chain.length - 1];
  }

  // Add a transaction to the pending list
  addTransaction(transaction) {
    this.pendingTransactions.push(transaction);
  }

  // Create a new block
  createBlock() {
    const previousBlock = this.getLatestBlock();

    const newBlock = new Block(
      previousBlock.index + 1,
      new Date().toISOString(),
      [...this.pendingTransactions],
      previousBlock.hash,
    );

    this.chain.push(newBlock);
    this.pendingTransactions = [];

    return newBlock;
  }

  // Validate the blockchain
  isChainValid() {
    for (let i = 1; i < this.chain.length; i++) {
      const currentBlock = this.chain[i];
      const previousBlock = this.chain[i - 1];

      // Check whether block data has changed
      if (currentBlock.hash !== currentBlock.calculateHash()) {
        return false;
      }

      // Check whether the previous hash matches
      if (currentBlock.previousHash !== previousBlock.hash) {
        return false;
      }
    }

    return true;
  }
}

// Create a blockchain instance
const blockchain = new Blockchain();

// API 1: Add a transaction
app.post("/transactions", (req, res) => {
  const { from, to, amount } = req.body;

  if (
    typeof from !== "string" ||
    !from.trim() ||
    typeof to !== "string" ||
    !to.trim() ||
    typeof amount !== "number" ||
    !Number.isFinite(amount) ||
    amount <= 0
  ) {
    return res.status(400).json({
      success: false,
      message: "Valid sender, receiver, and positive amount are required",
    });
  }

  const transaction = {
    from: from.trim(),
    to: to.trim(),
    amount,
    timestamp: new Date().toISOString(),
  };

  blockchain.addTransaction(transaction);

  return res.status(201).json({
    success: true,
    message: "Transaction added successfully",
    transaction,
  });
});

// API 2: Create a block
app.post("/create-block", (req, res) => {
  if (blockchain.pendingTransactions.length === 0) {
    return res.status(400).json({
      success: false,
      message: "No pending transactions available",
    });
  }

  const block = blockchain.createBlock();

  return res.status(201).json({
    success: true,
    message: "Block created successfully",
    block,
  });
});

// API 3: Get the entire blockchain
app.get("/chain", (req, res) => {
  return res.status(200).json({
    success: true,
    length: blockchain.chain.length,
    chain: blockchain.chain,
    pendingTransactions: blockchain.pendingTransactions,
  });
});

// Validate the blockchain
app.get("/chain/validate", (req, res) => {
  return res.status(200).json({
    success: true,
    valid: blockchain.isChainValid(),
  });
});

// Tamper with a block for testing
// Remove this endpoint in production.
app.post("/debug/tamper", (req, res) => {
  if (blockchain.chain.length < 2) {
    return res.status(400).json({
      success: false,
      message: "Create a block first",
    });
  }

  blockchain.chain[1].transactions[0].amount = 999999;

  return res.status(200).json({
    success: true,
    message: "Block modified for testing",
  });
});

app.listen(3000, () => {
  console.log(`Blockchain server running at http://localhost:3000`);
});
