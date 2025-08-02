import axios from 'axios';
import { logger } from './logger';
import { CAPTCHA_CONFIG } from '../config/constants';

export interface CaptchaSolution {
  success: boolean;
  solution?: string;
  error?: string;
}

export interface CaptchaChallenge {
  type: 'image' | 'recaptcha' | 'hcaptcha';
  data: string;
  siteKey?: string;
  pageUrl?: string;
}

/**
 * CAPTCHA Solver utility with multiple strategies
 */
export class CaptchaSolver {
  private static instance: CaptchaSolver;
  private attempts: Map<string, number> = new Map();

  private constructor() {}

  public static getInstance(): CaptchaSolver {
    if (!CaptchaSolver.instance) {
      CaptchaSolver.instance = new CaptchaSolver();
    }
    return CaptchaSolver.instance;
  }

  /**
   * Solve CAPTCHA using external service (2captcha)
   */
  public async solveWithExternalService(challenge: CaptchaChallenge): Promise<CaptchaSolution> {
    try {
      if (!CAPTCHA_CONFIG.API_KEY) {
        throw new Error('CAPTCHA API key not configured');
      }

      const requestData = {
        key: CAPTCHA_CONFIG.API_KEY,
        method: this.getMethodForChallenge(challenge.type),
        ...this.getRequestDataForChallenge(challenge),
      };

      logger.info('Submitting CAPTCHA to external service', { type: challenge.type });

      // Submit CAPTCHA to external service
      const submitResponse = await axios.post(`${CAPTCHA_CONFIG.SERVICE_URL}/in.php`, requestData, {
        timeout: CAPTCHA_CONFIG.TIMEOUT,
      });

      if (!submitResponse.data.startsWith('OK|')) {
        throw new Error(`Failed to submit CAPTCHA: ${submitResponse.data}`);
      }

      const captchaId = submitResponse.data.split('|')[1];
      logger.info('CAPTCHA submitted successfully', { captchaId });

      // Poll for solution
      const solution = await this.pollForSolution(captchaId);
      
      return {
        success: true,
        solution,
      };
    } catch (error) {
      logger.error('External CAPTCHA solving failed', { error: error.message });
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Get method for CAPTCHA type
   */
  private getMethodForChallenge(type: string): string {
    switch (type) {
      case 'image':
        return 'post';
      case 'recaptcha':
        return 'userrecaptcha';
      case 'hcaptcha':
        return 'hcaptcha';
      default:
        return 'post';
    }
  }

  /**
   * Get request data for CAPTCHA type
   */
  private getRequestDataForChallenge(challenge: CaptchaChallenge): any {
    switch (challenge.type) {
      case 'image':
        return {
          body: challenge.data,
          phrase: 0,
          regsense: 0,
          numeric: 0,
          calc: 0,
          min_len: 0,
          max_len: 0,
        };
      case 'recaptcha':
        return {
          googlekey: challenge.siteKey,
          pageurl: challenge.pageUrl,
        };
      case 'hcaptcha':
        return {
          sitekey: challenge.siteKey,
          pageurl: challenge.pageUrl,
        };
      default:
        return {};
    }
  }

  /**
   * Poll for CAPTCHA solution
   */
  private async pollForSolution(captchaId: string): Promise<string> {
    const maxAttempts = 60; // 5 minutes with 5-second intervals
    let attempts = 0;

    while (attempts < maxAttempts) {
      try {
        const response = await axios.get(`${CAPTCHA_CONFIG.SERVICE_URL}/res.php`, {
          params: {
            key: CAPTCHA_CONFIG.API_KEY,
            action: 'get',
            id: captchaId,
          },
          timeout: 10000,
        });

        if (response.data.startsWith('OK|')) {
          return response.data.split('|')[1];
        }

        if (response.data === 'CAPCHA_NOT_READY') {
          await new Promise(resolve => setTimeout(resolve, 5000)); // Wait 5 seconds
          attempts++;
          continue;
        }

        throw new Error(`CAPTCHA solving failed: ${response.data}`);
      } catch (error) {
        logger.error('Error polling for CAPTCHA solution', { error: error.message });
        throw error;
      }
    }

    throw new Error('CAPTCHA solving timeout');
  }

  /**
   * Manual CAPTCHA solving interface
   */
  public async solveManually(challenge: CaptchaChallenge): Promise<CaptchaSolution> {
    return new Promise((resolve) => {
      // In a real implementation, this would show a UI for manual solving
      // For now, we'll return a placeholder
      logger.warn('Manual CAPTCHA solving requested', { type: challenge.type });
      
      resolve({
        success: false,
        error: 'Manual CAPTCHA solving not implemented in this version',
      });
    });
  }

  /**
   * Check if CAPTCHA solving is available
   */
  public isAvailable(): boolean {
    return !!CAPTCHA_CONFIG.API_KEY;
  }

  /**
   * Get attempt count for a specific challenge
   */
  public getAttemptCount(challengeId: string): number {
    return this.attempts.get(challengeId) || 0;
  }

  /**
   * Increment attempt count for a specific challenge
   */
  public incrementAttempts(challengeId: string): void {
    const current = this.attempts.get(challengeId) || 0;
    this.attempts.set(challengeId, current + 1);
  }

  /**
   * Reset attempt count for a specific challenge
   */
  public resetAttempts(challengeId: string): void {
    this.attempts.delete(challengeId);
  }

  /**
   * Check if maximum attempts exceeded
   */
  public isMaxAttemptsExceeded(challengeId: string): boolean {
    return this.getAttemptCount(challengeId) >= CAPTCHA_CONFIG.MAX_ATTEMPTS;
  }
}

// Export singleton instance
export const captchaSolver = CaptchaSolver.getInstance(); 