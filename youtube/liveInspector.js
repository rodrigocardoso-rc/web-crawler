const listener = require("./listener");
const STATUS = require("../models/Status");

const TIME_BETWEEN_RETRIES = 10 * 1000 * 60;

class LiveInspector {
  constructor({ name, channel }, browser) {
    this.name = name;
    this.channel = channel;

    this.page = null;
    this.browser = browser;

    this.status = STATUS.STARTING;
    this.retry = null;

    this.startMonitoring();
  }

  async ensurePage() {
    if (this.page) {
      await this.page.close();
    }

    this.page = await this.browser.newPage();
    await this.page.setViewport({ width: 1024, height: 960 });
    await this.page.goto(this.channel, { waitUntil: "domcontentloaded" });
  }

  async startMonitoring() {
    try {
      await this.ensurePage();

      await listener(this.name, this.page);

      this.status = STATUS.ONLINE;
      this.retry = null;
    } catch (error) {
      console.error(`🔴 ${this.name} is OFFLINE`);
      console.error(error);
      this.status = STATUS.OFFLINE;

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
    }

    console.log(`⏳ ${this.name} (YOUTUBE) retry em ${TIME_BETWEEN_RETRIES / 1000 / 60} min.`);

    setTimeout(() => {
      this.retry.count += 1;
      this.retry.lastTried = new Date();
      this.startMonitoring();
    }, TIME_BETWEEN_RETRIES);
  }
}

module.exports = LiveInspector;
