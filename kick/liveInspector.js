const puppeteer = require("puppeteer");
const STATUS = require("../models/Status");
const listener = require("./listener");

const TIME_BETWEEN_RETRIES = 10 * 1000 * 60;

class LiveInspector {
  constructor({ name, channel }) {
    this.name = name;
    this.channel = channel;

    this.page = null;
    this.browser = null;
    this.retry = null;

    this.status = STATUS.STARTING;
    this.startMonitoring();
  }

  async ensurePage() {
    if (this.page) {
      await this.page.close();
      this.page = null;
    }

    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }

    this.browser = await puppeteer.launch({
      headless: false,
      args: ["--no-sandbox", "--disable-setuid-sandbox", "--mute-audio"],
    });

    this.page = await this.browser.newPage();

    await this.page.setViewport({ width: 1024, height: 960 });
    await this.page.goto(this.channel, { waitUntil: "domcontentloaded" });
  }

  async startMonitoring() {
    await this.ensurePage();

    try {
      await listener(this.name, this.page);

      this.status = STATUS.ONLINE;
      this.retry = null;
    } catch (error) {
      console.error(`🔴 ${this.name} is OFFLINE`);
      console.error(error);
      this.startRetryMechanism();
    }
  }

  startRetryMechanism() {
    this.status = STATUS.OFFLINE;

    if (!this.retry) {
      this.retry = {
        firstTried: new Date(),
        lastTried: new Date(),
        count: 0
      };
    } else {
      this.retry.lastTried = new Date();
      this.retry.count += 1;
    }

    console.log(`⏳ ${this.name} (KICK) retry em ${TIME_BETWEEN_RETRIES / 1000 / 60} min.`);

    setTimeout(() => {
      this.retry.count += 1;
      this.retry.lastTried = new Date();
      this.startMonitoring();
    }, TIME_BETWEEN_RETRIES);
  }

  stop() {
    if (this.browser) {
      this.page.close();
      this.browser.close();

      this.page = null;
      this.browser = null;
    }
  }

  getNextRetry() {
    if (!this.retry) return null;

    const nextMs = this.retry.lastTried.getTime() + TIME_BETWEEN_RETRIES;
    const diffMs = nextMs - Date.now();
    const diffMin = Math.ceil(diffMs / 1000 / 60);

    return diffMin > 0 ? diffMin : 0;
  }
}

module.exports = LiveInspector;
