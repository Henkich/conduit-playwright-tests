import { test, expect } from '../fixtures';
import { generateEmail } from '../helpers/data';
import { GUEST } from '../helpers/auth';
import * as allure from 'allure-js-commons';
import { EPIC, FEATURE } from '../helpers/allure';
import { createUser } from '../helpers/api';

test.describe('Login', () => {
  test.use({ storageState: GUEST });

  test.beforeEach(async ({ loginPage }) => {
    await allure.epic(EPIC.auth);
    await loginPage.open();
  });

  test('user can log in with valid credentials', async ({ page, navbar, user, loginPage }) => {
    await allure.feature(FEATURE.login);
    await allure.severity(allure.Severity.CRITICAL);
    await loginPage.login(user.email, user.password);
    await expect(page).toHaveURL(/\/#\/$/);
    await expect(navbar.newArticleLink).toBeVisible();
    await expect(navbar.userMenu).toHaveText(user.username);
  });

  test('user can log in with 4 chars password', async ({ page, navbar, loginPage, request }) => {
    await allure.feature(FEATURE.login);
    await allure.severity(allure.Severity.NORMAL);
    const user = await createUser(request, { password: 'asdf' });

    await loginPage.login(user.email, user.password);
    test.fail(true, 'BUG: sign-up accepts a 4-character password, login form requires 5+');
    await expect(page).toHaveURL(/\/#\/$/);
    await expect(navbar.newArticleLink).toBeVisible();
    await expect(navbar.userMenu).toHaveText(user.username);
  });

  test('shows error for wrong password', async ({ page, loginPage, user }) => {
    await allure.feature(FEATURE.login);
    await allure.severity(allure.Severity.NORMAL);
    await loginPage.login(user.email, 'WrongPass1');

    await expect(loginPage.errorMessage).toBeVisible();
    await expect(loginPage.errorMessage).toHaveText('Wrong email/password combination');
    await expect(page).toHaveURL(/\/#\/login$/);
  });

  test('shows error for unknown email', async ({ page, loginPage, user }) => {
    await allure.feature(FEATURE.login);
    await allure.severity(allure.Severity.NORMAL);
    test.fail(
      true,
      'BUG: different error for unknown email reveals registered emails (user enumeration)',
    );

    await loginPage.login(generateEmail(), user.password);

    await expect(loginPage.errorMessage).toBeVisible();
    await expect(loginPage.errorMessage).toHaveText('Wrong email/password combination');
    await expect(page).toHaveURL(/\/#\/login$/);
  });

  test('empty password cannot be sent', async ({ page, loginPage }) => {
    await allure.feature(FEATURE.login);
    await allure.severity(allure.Severity.NORMAL);
    await loginPage.fillEmail(generateEmail());
    await loginPage.submitButton.click();

    const isMissing = await loginPage.passwordInput.evaluate(
      (input: HTMLInputElement) => input.validity.valueMissing,
    );
    expect(isMissing).toBe(true);
    await expect(page).toHaveURL(/\/#\/login$/);
  });

  test('keeps user logged in after page reload', async ({ page, user, loginPage, navbar }) => {
    await allure.feature(FEATURE.session);
    await allure.severity(allure.Severity.NORMAL);
    await loginPage.login(user.email, user.password);
    await expect(page).toHaveURL(/\/#\/$/);

    await page.reload();
    await expect(page).toHaveURL(/\/#\/$/);
    await expect(navbar.newArticleLink).toBeVisible();
    await expect(navbar.userMenu).toHaveText(user.username);
  });
});
