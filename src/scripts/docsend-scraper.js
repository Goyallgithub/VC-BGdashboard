const puppeteer = require('puppeteer');

async function scrapeDocSend(url, userEmail) {
  console.log(`Starting Puppeteer for DocSend: ${url}`);
  const browser = await puppeteer.launch({ 
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox'] 
  });
  const page = await browser.newPage();
  
  // Set a large viewport for good resolution
  await page.setViewport({ width: 1280, height: 800 });
  
  try {
    await page.goto(url, { waitUntil: 'networkidle2' });
    
    // Check if email gate exists
    const emailInput = await page.$('input[type="email"]');
    if (emailInput) {
      console.log('DocSend requested an email. Inputting...');
      await emailInput.type(userEmail);
      
      // Look for the submit button or just press Enter
      await page.keyboard.press('Enter');
      // Wait for navigation or network to settle
      await page.waitForNavigation({ waitUntil: 'networkidle2' }).catch(() => {});
    }

    // Wait for the actual document viewer to appear
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    const screenshots = [];
    const maxSlides = 5; // Limiting to 5 to save OpenAI tokens and avoid payload size limits
    
    console.log('Taking screenshots of the slides...');
    for (let i = 0; i < maxSlides; i++) {
      // Take screenshot as base64 (low quality to save payload size)
      const b64 = await page.screenshot({ encoding: 'base64', type: 'jpeg', quality: 60 });
      screenshots.push(b64);
      
      // Press right arrow to go to next slide
      await page.keyboard.press('ArrowRight');
      
      // Wait for slide transition
      await new Promise(resolve => setTimeout(resolve, 1500));
    }
    
    await browser.close();
    return screenshots;
  } catch (error) {
    console.error('DocSend Scraper Error:', error.message);
    if (browser) await browser.close();
    return [];
  }
}

module.exports = { scrapeDocSend };
