import { test, expect } from '../../fixtures';
import { createArticle, createUser } from '../../helpers/api';
import * as allure from 'allure-js-commons';
import { EPIC, FEATURE } from '../../helpers/allure';

test.describe('GET /api/articles', () => {
  test.beforeEach(async () => {
    await allure.epic(EPIC.articles);
  });

  test('filters articles by author', async ({ request, user }) => {
    await allure.feature(FEATURE.articleList);
    await allure.severity(allure.Severity.NORMAL);
    test.fail(true, 'BUG: articlesCount counts article-tag rows, not articles');
    const creator = await createUser(request);
    const article1 = await createArticle(request, creator.token);
    const article2 = await createArticle(request, creator.token);
    const response = await request.get(`/api/articles`, {
      headers: { Authorization: `Token ${user.token}` },
      params: { author: creator.username },
    });

    expect(response.status()).toBe(200);
    const json = await response.json();

    const slugs = json.articles.map((a: { slug: string }) => a.slug);
    expect(slugs).toEqual(expect.arrayContaining([article1.slug, article2.slug]));
    expect(json.articles).toHaveLength(2);
    expect.soft(json.articlesCount).toBe(2);
  });

  test('filters articles by tag', async ({ request, user }) => {
    await allure.feature(FEATURE.tags);
    await allure.severity(allure.Severity.NORMAL);
    const creator = await createUser(request);
    const article1 = await createArticle(request, creator.token);
    const tag = article1.tagList[1];

    const response = await request.get(`/api/articles`, {
      headers: { Authorization: `Token ${user.token}` },
      params: { tag: tag },
    });

    expect(response.status()).toBe(200);
    const json = await response.json();

    const slugs = json.articles.map((a: { slug: string }) => a.slug);
    expect(slugs).toContain(article1.slug);
    for (const a of json.articles) {
      expect(a.tagList).toContain(tag);
    }
  });
});

test.describe('GET /api/articles pagination', () => {
  test.beforeEach(async () => {
    await allure.epic(EPIC.articles);
  });

  test('returns the newest articles up to limit', async ({ request }) => {
    await allure.feature(FEATURE.articleList);
    await allure.severity(allure.Severity.NORMAL);

    const creator = await createUser(request);
    await createArticle(request, creator.token);
    const article2 = await createArticle(request, creator.token);
    const article3 = await createArticle(request, creator.token);
    const response = await request.get(`/api/articles`, {
      params: { author: creator.username, limit: 2 },
    });

    expect(response.status()).toBe(200);
    const json = await response.json();

    const slugs = json.articles.map((a: { slug: string }) => a.slug);
    expect(slugs).toEqual([article3.slug, article2.slug]);
  });

  test('skip articles by offset', async ({ request }) => {
    await allure.feature(FEATURE.articleList);
    await allure.severity(allure.Severity.NORMAL);

    const creator = await createUser(request);
    const article1 = await createArticle(request, creator.token);
    const article2 = await createArticle(request, creator.token);
    await createArticle(request, creator.token);
    const response = await request.get(`/api/articles`, {
      params: { author: creator.username, offset: 1, limit: 2 },
    });

    expect(response.status()).toBe(200);
    const json = await response.json();

    const slugs = json.articles.map((a: { slug: string }) => a.slug);
    test.fail(true, 'BUG: offset skip amount of pages instead of articles');
    expect(slugs).toEqual([article2.slug, article1.slug]);
  });

  test('default limit articles', async ({ request }) => {
    await allure.feature(FEATURE.articleList);
    await allure.severity(allure.Severity.NORMAL);

    const creator = await createUser(request);

    const slugCreatedArticles: string[] = [];
    for (let i = 0; i < 4; i++) {
      const article = await createArticle(request, creator.token);
      slugCreatedArticles.push(article.slug);
    }

    const response = await request.get(`/api/articles`, {
      params: { author: creator.username },
    });

    expect(response.status()).toBe(200);
    const json = await response.json();

    const slugs = json.articles.map((a: { slug: string }) => a.slug);
    test.fail(true, 'BUG: Default limit is 3 instead of 20');
    expect(slugs).toEqual([...slugCreatedArticles].reverse());
  });
});
