import { chromium, Browser, Page, BrowserContext } from 'playwright';
import { logger } from '../utils/logger';
import { COURT_CONFIG, SCRAPING_CONFIG } from '../config/constants';
import { captchaSolver, CaptchaChallenge } from '../utils/captchaSolver';
import { delay, retry } from '../utils/helpers';

export interface CaseSearchParams {
  caseType: string;
  caseNumber: string;
  filingYear: number;
}

export interface CaseDetails {
  caseNumber: string;
  caseType: string;
  filingYear: number;
  petitionerName?: string;
  respondentName?: string;
  filingDate?: Date;
  nextHearingDate?: Date;
  caseStatus?: string;
  orders: OrderDetails[];
}

export interface OrderDetails {
  orderDate?: Date;
  orderType?: string;
  pdfUrl?: string;
  pdfFilename?: string;
}

export interface ScrapingResult {
  success: boolean;
  data?: CaseDetails;
  error?: string;
  captchaRequired?: boolean;
}

/**
 * Court Scraper Service using Playwright with stealth capabilities
 */
export class CourtScraperService {
  private browser: Browser | null = null;
  private context: BrowserContext | null = null;
  private page: Page | null = null;
  private isInitialized = false;

  /**
   * Initialize the browser and context
   */
  private async initialize(): Promise<void> {
    if (this.isInitialized) return;

    try {
      logger.info('Initializing Playwright browser');

      this.browser = await chromium.launch({
        headless: true,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-accelerated-2d-canvas',
          '--no-first-run',
          '--no-zygote',
          '--disable-gpu',
          '--disable-background-timer-throttling',
          '--disable-backgrounding-occluded-windows',
          '--disable-renderer-backgrounding',
        ],
      });

      this.context = await this.browser.newContext({
        userAgent: this.getRandomUserAgent(),
        viewport: { width: 1920, height: 1080 },
        locale: 'en-US',
        timezoneId: 'Asia/Kolkata',
        extraHTTPHeaders: {
          'Accept-Language': 'en-US,en;q=0.9',
          'Accept-Encoding': 'gzip, deflate, br',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
          'Cache-Control': 'no-cache',
          'Pragma': 'no-cache',
        },
      });

      // Add stealth scripts
      await this.context.addInitScript(() => {
        // Override webdriver property
        Object.defineProperty(navigator, 'webdriver', {
          get: () => undefined,
        });

        // Override plugins
        Object.defineProperty(navigator, 'plugins', {
          get: () => [1, 2, 3, 4, 5],
        });

        // Override languages
        Object.defineProperty(navigator, 'languages', {
          get: () => ['en-US', 'en'],
        });

        // Override permissions
        const originalQuery = window.navigator.permissions.query;
        window.navigator.permissions.query = (parameters) => (
          parameters.name === 'notifications' ?
            Promise.resolve({ state: Notification.permission }) :
            originalQuery(parameters)
        );
      });

      this.page = await this.context.newPage();

      // Set additional headers
      await this.page.setExtraHTTPHeaders({
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
        'Accept-Encoding': 'gzip, deflate, br',
        'DNT': '1',
        'Connection': 'keep-alive',
        'Upgrade-Insecure-Requests': '1',
      });

      this.isInitialized = true;
      logger.info('Playwright browser initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize Playwright browser', { error: error.message });
      throw error;
    }
  }

  /**
   * Get random user agent
   */
  private getRandomUserAgent(): string {
    const userAgents = SCRAPING_CONFIG.USER_AGENTS;
    return userAgents[Math.floor(Math.random() * userAgents.length)];
  }

  /**
   * Search for case details
   */
  public async searchCase(params: CaseSearchParams): Promise<ScrapingResult> {
    try {
      await this.initialize();

      if (!this.page) {
        throw new Error('Page not initialized');
      }

      logger.info('Starting case search', { params });

      // Navigate to the court website
      await this.page.goto(COURT_CONFIG.DELHI_HIGH_COURT.SEARCH_URL, {
        waitUntil: 'networkidle',
        timeout: SCRAPING_CONFIG.TIMEOUT,
      });

      // Wait for page to load
      await delay(2000);

      // Check for CAPTCHA
      const captchaDetected = await this.detectCaptcha();
      if (captchaDetected) {
        logger.warn('CAPTCHA detected during case search');
        return await this.handleCaptcha(params);
      }

      // Fill the search form
      await this.fillSearchForm(params);

      // Submit the form
      await this.submitSearchForm();

      // Wait for results
      await delay(3000);

      // Check for CAPTCHA after submission
      const captchaAfterSubmit = await this.detectCaptcha();
      if (captchaAfterSubmit) {
        logger.warn('CAPTCHA detected after form submission');
        return await this.handleCaptcha(params);
      }

      // Extract case details
      const caseDetails = await this.extractCaseDetails(params);

      if (!caseDetails) {
        return {
          success: false,
          error: 'Case not found or no results returned',
        };
      }

      logger.info('Case search completed successfully', { caseNumber: params.caseNumber });
      return {
        success: true,
        data: caseDetails,
      };
    } catch (error) {
      logger.error('Case search failed', { error: error.message, params });
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Detect CAPTCHA on the page
   */
  private async detectCaptcha(): Promise<boolean> {
    if (!this.page) return false;

    try {
      // Check for common CAPTCHA elements
      const captchaSelectors = [
        'input[name*="captcha"]',
        'input[name*="recaptcha"]',
        'div[class*="captcha"]',
        'div[class*="recaptcha"]',
        'iframe[src*="recaptcha"]',
        'iframe[src*="captcha"]',
      ];

      for (const selector of captchaSelectors) {
        const element = await this.page.$(selector);
        if (element) {
          logger.info('CAPTCHA detected', { selector });
          return true;
        }
      }

      return false;
    } catch (error) {
      logger.error('Error detecting CAPTCHA', { error: error.message });
      return false;
    }
  }

  /**
   * Handle CAPTCHA challenge
   */
  private async handleCaptcha(params: CaseSearchParams): Promise<ScrapingResult> {
    try {
      // Try to solve CAPTCHA using external service
      if (captchaSolver.isAvailable()) {
        const challenge = await this.extractCaptchaChallenge();
        if (challenge) {
          const solution = await captchaSolver.solveWithExternalService(challenge);
          if (solution.success && solution.solution) {
            await this.solveCaptcha(solution.solution);
            // Retry the search after solving CAPTCHA
            return await this.searchCase(params);
          }
        }
      }

      return {
        success: false,
        error: 'CAPTCHA verification required',
        captchaRequired: true,
      };
    } catch (error) {
      logger.error('CAPTCHA handling failed', { error: error.message });
      return {
        success: false,
        error: 'CAPTCHA handling failed',
        captchaRequired: true,
      };
    }
  }

  /**
   * Extract CAPTCHA challenge from page
   */
  private async extractCaptchaChallenge(): Promise<CaptchaChallenge | null> {
    if (!this.page) return null;

    try {
      // This is a simplified implementation
      // In a real scenario, you'd need to extract the actual CAPTCHA data
      const captchaInput = await this.page.$('input[name*="captcha"]');
      if (captchaInput) {
        return {
          type: 'image',
          data: 'captcha_image_data', // This would need to be extracted from the page
        };
      }

      return null;
    } catch (error) {
      logger.error('Error extracting CAPTCHA challenge', { error: error.message });
      return null;
    }
  }

  /**
   * Solve CAPTCHA with provided solution
   */
  private async solveCaptcha(solution: string): Promise<void> {
    if (!this.page) return;

    try {
      const captchaInput = await this.page.$('input[name*="captcha"]');
      if (captchaInput) {
        await captchaInput.fill(solution);
        logger.info('CAPTCHA solution entered');
      }
    } catch (error) {
      logger.error('Error solving CAPTCHA', { error: error.message });
      throw error;
    }
  }

  /**
   * Fill the search form with case details
   */
  private async fillSearchForm(params: CaseSearchParams): Promise<void> {
    if (!this.page) throw new Error('Page not initialized');

    try {
      // Fill case type
      const caseTypeSelect = await this.page.$('select[name="case_type"], input[name="case_type"]');
      if (caseTypeSelect) {
        await caseTypeSelect.selectOption(params.caseType);
      }

      // Fill case number
      const caseNumberInput = await this.page.$('input[name="case_number"], input[name="case_no"]');
      if (caseNumberInput) {
        await caseNumberInput.fill(params.caseNumber);
      }

      // Fill filing year
      const filingYearInput = await this.page.$('input[name="filing_year"], input[name="year"]');
      if (filingYearInput) {
        await filingYearInput.fill(params.filingYear.toString());
      }

      logger.debug('Search form filled', { params });
    } catch (error) {
      logger.error('Error filling search form', { error: error.message });
      throw error;
    }
  }

  /**
   * Submit the search form
   */
  private async submitSearchForm(): Promise<void> {
    if (!this.page) throw new Error('Page not initialized');

    try {
      // Find and click submit button
      const submitButton = await this.page.$('input[type="submit"], button[type="submit"], button:has-text("Search")');
      if (submitButton) {
        await submitButton.click();
        logger.debug('Search form submitted');
      } else {
        throw new Error('Submit button not found');
      }
    } catch (error) {
      logger.error('Error submitting search form', { error: error.message });
      throw error;
    }
  }

  /**
   * Extract case details from the results page
   */
  private async extractCaseDetails(params: CaseSearchParams): Promise<CaseDetails | null> {
    if (!this.page) return null;

    try {
      // Check if results are available
      const noResults = await this.page.$('.no-results, .error-message, text="No cases found"');
      if (noResults) {
        logger.info('No results found for case search', { params });
        return null;
      }

      // Extract case information
      const caseDetails: CaseDetails = {
        caseNumber: params.caseNumber,
        caseType: params.caseType,
        filingYear: params.filingYear,
        orders: [],
      };

      // Extract petitioner name
      const petitionerElement = await this.page.$('.petitioner, [data-field="petitioner"]');
      if (petitionerElement) {
        caseDetails.petitionerName = await petitionerElement.textContent() || undefined;
      }

      // Extract respondent name
      const respondentElement = await this.page.$('.respondent, [data-field="respondent"]');
      if (respondentElement) {
        caseDetails.respondentName = await respondentElement.textContent() || undefined;
      }

      // Extract filing date
      const filingDateElement = await this.page.$('.filing-date, [data-field="filing_date"]');
      if (filingDateElement) {
        const filingDateText = await filingDateElement.textContent();
        if (filingDateText) {
          caseDetails.filingDate = new Date(filingDateText);
        }
      }

      // Extract next hearing date
      const nextHearingElement = await this.page.$('.next-hearing, [data-field="next_hearing"]');
      if (nextHearingElement) {
        const nextHearingText = await nextHearingElement.textContent();
        if (nextHearingText) {
          caseDetails.nextHearingDate = new Date(nextHearingText);
        }
      }

      // Extract case status
      const statusElement = await this.page.$('.case-status, [data-field="status"]');
      if (statusElement) {
        caseDetails.caseStatus = await statusElement.textContent() || undefined;
      }

      // Extract orders/judgments
      const orderElements = await this.page.$$('.order-item, .judgment-item, [data-type="order"]');
      for (const orderElement of orderElements) {
        const order: OrderDetails = {};

        // Extract order date
        const orderDateElement = await orderElement.$('.order-date, [data-field="order_date"]');
        if (orderDateElement) {
          const orderDateText = await orderDateElement.textContent();
          if (orderDateText) {
            order.orderDate = new Date(orderDateText);
          }
        }

        // Extract order type
        const orderTypeElement = await orderElement.$('.order-type, [data-field="order_type"]');
        if (orderTypeElement) {
          order.orderType = await orderTypeElement.textContent() || undefined;
        }

        // Extract PDF link
        const pdfLinkElement = await orderElement.$('a[href*=".pdf"], a[href*="download"]');
        if (pdfLinkElement) {
          order.pdfUrl = await pdfLinkElement.getAttribute('href') || undefined;
          if (order.pdfUrl) {
            order.pdfFilename = this.extractFilenameFromUrl(order.pdfUrl);
          }
        }

        caseDetails.orders.push(order);
      }

      logger.info('Case details extracted successfully', { caseNumber: params.caseNumber });
      return caseDetails;
    } catch (error) {
      logger.error('Error extracting case details', { error: error.message });
      return null;
    }
  }

  /**
   * Extract filename from URL
   */
  private extractFilenameFromUrl(url: string): string {
    try {
      const urlObj = new URL(url);
      const pathname = urlObj.pathname;
      const filename = pathname.split('/').pop();
      return filename || 'document.pdf';
    } catch {
      return 'document.pdf';
    }
  }

  /**
   * Close browser and cleanup
   */
  public async cleanup(): Promise<void> {
    try {
      if (this.page) {
        await this.page.close();
        this.page = null;
      }

      if (this.context) {
        await this.context.close();
        this.context = null;
      }

      if (this.browser) {
        await this.browser.close();
        this.browser = null;
      }

      this.isInitialized = false;
      logger.info('Browser cleanup completed');
    } catch (error) {
      logger.error('Error during browser cleanup', { error: error.message });
    }
  }
}

// Export singleton instance
export const courtScraperService = new CourtScraperService(); 