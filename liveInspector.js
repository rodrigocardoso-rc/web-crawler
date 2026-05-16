const puppeteer = require("puppeteer");
const STATUS = require("./models/Status");

const TIME_BETWEEN_RETRIES = 1 * 1000 * 60; // 60 minutos

class LiveInspector {
  constructor({ name, channel, platform }, listener) {

    this.name = name;
    this.channel = channel;
    this.platform = platform;
    this.listener = listener;
    this.page = null;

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
      if (this.platform !== "TWITCH") {
        this.browser = await puppeteer.launch({
          headless: false,
          args: ["--no-sandbox", "--disable-setuid-sandbox", "--mute-audio"],
        });

        await this.ensurePage();
      }

      if (this.platform !== "TWITCH") {
        await this.listener(this.name, this.page);
      } else {
        await this.listener(this.name, this.channel);
      }

      this.status = STATUS.ONLINE;
      this.retry = null;
    } catch (error) {
      console.error(`🔴 ${this.name} is OFFLINE on ${this.platform}`);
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

    console.log(`⏳ ${this.name} (${this.platform}) retry em ${TIME_BETWEEN_RETRIES / 1000 / 60} min.`);

    setTimeout(() => this.doRetry(), TIME_BETWEEN_RETRIES);
  }

  doRetry() {
    this.retry.count += 1;
    this.retry.lastTried = new Date();
    this.startMonitoring();
  }

  getStatus() {
    return this.status;
  }

  stop() {
    if (this.browser) {
      this.page.close();;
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
