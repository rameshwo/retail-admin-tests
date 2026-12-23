import { test, expect } from '@playwright/test';

test.describe('Playwright visual comparisons', () => {

  test('retail dashboard matches its visual baseline', async ({
    page,
  }) => {
    await page.setViewportSize({
      width: 1440,
      height: 900,
    });

    await page.setContent(`
      <!DOCTYPE html>
      <html lang="en">
        <head>
          <meta charset="UTF-8">
          <title>Retail Admin Visual Test</title>
          <style>
            * {
              box-sizing: border-box;
            }

            body {
              margin: 0;
              font-family: Arial, sans-serif;
              background: #f4f6f9;
              color: #202938;
            }

            header {
              height: 68px;
              background: #ffffff;
              border-bottom: 1px solid #e2e6ec;
              display: flex;
              align-items: center;
              justify-content: space-between;
              padding: 0 32px;
            }

            .brand {
              font-size: 21px;
              font-weight: 700;
            }

            .user {
              color: #586579;
              font-size: 14px;
            }

            main {
              padding: 32px;
            }

            h1 {
              margin: 0 0 8px;
              font-size: 26px;
            }

            .subtitle {
              color: #687588;
              margin-bottom: 28px;
            }

            .cards {
              display: grid;
              grid-template-columns: repeat(3, 1fr);
              gap: 20px;
            }

            .card {
              background: #ffffff;
              border: 1px solid #e2e6ec;
              border-radius: 10px;
              padding: 22px;
              min-height: 130px;
            }

            .card-label {
              color: #687588;
              font-size: 14px;
            }

            .card-value {
              font-size: 29px;
              font-weight: 700;
              margin-top: 14px;
            }

            .section {
              margin-top: 28px;
              background: #ffffff;
              border: 1px solid #e2e6ec;
              border-radius: 10px;
              padding: 22px;
            }

            .section h2 {
              margin: 0 0 18px;
              font-size: 18px;
            }

            table {
              width: 100%;
              border-collapse: collapse;
              text-align: left;
            }

            th, td {
              padding: 13px;
              border-bottom: 1px solid #edf0f4;
              font-size: 14px;
            }

            th {
              color: #687588;
              background: #fafbfd;
            }

            .status {
              color: #18794e;
              font-weight: 600;
            }
          </style>
        </head>

        <body>
          <header>
            <div class="brand">Retail Admin</div>
            <div class="user">QA Demo Store</div>
          </header>

          <main>
            <h1>Overview</h1>
            <div class="subtitle">Retail business dashboard</div>

            <div class="cards">
              <div class="card">
                <div class="card-label">Total sales</div>
                <div class="card-value">$12,450</div>
              </div>

              <div class="card">
                <div class="card-label">Products</div>
                <div class="card-value">248</div>
              </div>

              <div class="card">
                <div class="card-label">Customers</div>
                <div class="card-value">156</div>
              </div>
            </div>

            <section class="section">
              <h2>Recent activity</h2>

              <table>
                <thead>
                  <tr>
                    <th>Reference</th>
                    <th>Activity</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  <tr>
                    <td>QA-1001</td>
                    <td>Product catalogue reviewed</td>
                    <td class="status">Completed</td>
                  </tr>

                  <tr>
                    <td>QA-1002</td>
                    <td>Inventory screen audited</td>
                    <td class="status">Completed</td>
                  </tr>

                  <tr>
                    <td>QA-1003</td>
                    <td>Dashboard visual review</td>
                    <td class="status">Pending</td>
                  </tr>
                </tbody>
              </table>
            </section>
          </main>
        </body>
      </html>
    `);

    await page.mouse.move(-1, -1);

    await expect(page).toHaveScreenshot(
      'retail-dashboard.png',
      {
        fullPage: true,
        animations: 'disabled',
        caret: 'hide',
        scale: 'css',
        threshold: 0.15,
        maxDiffPixels: 0,
      }
    );
  });
});
