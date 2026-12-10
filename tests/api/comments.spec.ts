import { test, expect } from '../../fixtures';
import { createArticle, createUser } from '../../helpers/api';
import * as allure from 'allure-js-commons';
import { EPIC, FEATURE } from '../../helpers/allure';
import { generateArticleName, uniqueId } from '../../helpers/data';
import { validateSchema } from '../../helpers/schema';
import { createComment } from '../../helpers/api';

test.describe('/api/articles/:slug/comments', () => {
  test.beforeEach(async () => {
    await allure.epic(EPIC.articles);
    await allure.feature(FEATURE.comments);
  });

  test('logged in user can post comment on article', async ({ request, user }) => {
    await allure.severity(allure.Severity.CRITICAL);
    const article = await createArticle(request, user.token);
    const commenter = await createUser(request);
    const comment = uniqueId();
    const response = await request.post(`/api/articles/${article.slug}/comments`, {
      headers: { Authorization: `Token ${commenter.token}` },
      data: { comment: { body: comment } },
    });

    expect(response.status()).toBe(201);
    const json = await response.json();

    expect(json).toMatchObject({
      comment: {
        id: expect.any(Number),
        body: comment,
        author: {
          username: commenter.username,
          bio: null,
          image: null,
          following: false,
        },
      },
    });

    const getResponse = await request.get(`/api/articles/${article.slug}/comments`);
    expect(getResponse.status()).toBe(200);
    const getJson = await getResponse.json();
    expect(getJson.comments).toHaveLength(1);
    expect(getJson).toMatchObject({
      comments: [
        {
          id: json.comment.id,
          body: comment,
          author: {
            username: commenter.username,
            bio: null,
            image: null,
            following: false,
          },
        },
      ],
    });
  });

  test('not logged in user cannot post comment on article', async ({ request, user }) => {
    await allure.severity(allure.Severity.NORMAL);
    const article = await createArticle(request, user.token);
    const comment = uniqueId();
    const response = await request.post(`/api/articles/${article.slug}/comments`, {
      data: { comment: { body: comment } },
    });

    expect(response.status()).toBe(401);
    const json = await response.json();
    expect(json.errors).toBeDefined();

    const getResponse = await request.get(`/api/articles/${article.slug}/comments`);
    expect(getResponse.status()).toBe(200);
    const getJson = await getResponse.json();
    expect(getJson.comments).toHaveLength(0);
  });

  test('returns 404 for an unknown slug', async ({ request, user }) => {
    await allure.severity(allure.Severity.NORMAL);
    const comment = uniqueId();
    const slug = generateArticleName();
    const response = await request.post(`/api/articles/${slug}/comments`, {
      headers: { Authorization: `Token ${user.token}` },
      data: { comment: { body: comment } },
    });

    expect(response.status()).toBe(404);
    const json = await response.json();
    expect(json.errors).toBeDefined();
  });

  test('returns 422 for an empty body', async ({ request, user }) => {
    await allure.severity(allure.Severity.NORMAL);
    const commenter = await createUser(request);
    const article = await createArticle(request, user.token);
    const response = await request.post(`/api/articles/${article.slug}/comments`, {
      headers: { Authorization: `Token ${commenter.token}` },
      data: { comment: { body: '' } },
    });

    expect(response.status()).toBe(422);
    const json = await response.json();
    expect(json.errors).toBeDefined();

    const getResponse = await request.get(`/api/articles/${article.slug}/comments`);
    expect(getResponse.status()).toBe(200);
    const getJson = await getResponse.json();
    expect(getJson.comments).toHaveLength(0);
  });

  test('returns 422 without body', async ({ request, user }) => {
    await allure.severity(allure.Severity.NORMAL);
    const commenter = await createUser(request);
    const article = await createArticle(request, user.token);
    const response = await request.post(`/api/articles/${article.slug}/comments`, {
      headers: { Authorization: `Token ${commenter.token}` },
      data: { comment: {} },
    });

    expect(response.status()).toBe(422);
    const json = await response.json();
    expect(json.errors).toBeDefined();

    const getResponse = await request.get(`/api/articles/${article.slug}/comments`);
    expect(getResponse.status()).toBe(200);
    const getJson = await getResponse.json();
    expect(getJson.comments).toHaveLength(0);
  });

  test('returns 422 without the comment wrapper', async ({ request, user }) => {
    await allure.severity(allure.Severity.NORMAL);
    const commenter = await createUser(request);
    const article = await createArticle(request, user.token);
    const response = await request.post(`/api/articles/${article.slug}/comments`, {
      headers: { Authorization: `Token ${commenter.token}` },
      data: {},
    });
    test.fail(true, 'BUG: returns 500 instead of 422');
    expect(response.status()).toBe(422);
    const json = await response.json();
    expect(json.errors).toBeDefined();

    const getResponse = await request.get(`/api/articles/${article.slug}/comments`);
    expect(getResponse.status()).toBe(200);
    const getJson = await getResponse.json();
    expect(getJson.comments).toHaveLength(0);
  });

  test('returns a comment matching the contract', async ({ request, user }) => {
    await allure.severity(allure.Severity.CRITICAL);
    const commenter = await createUser(request);
    const comment = uniqueId();
    const article = await createArticle(request, user.token);
    const response = await request.post(`/api/articles/${article.slug}/comments`, {
      headers: { Authorization: `Token ${commenter.token}` },
      data: { comment: { body: comment } },
    });

    expect(response.status()).toBe(201);
    const json = await response.json();

    expect(validateSchema('Comment', json.comment)).toEqual([]);
  });

  test('comment owner deletes the comment', async ({ request, user }) => {
    await allure.severity(allure.Severity.CRITICAL);
    const article = await createArticle(request, user.token);
    const commenter = await createUser(request);
    const comment = await createComment(request, commenter.token, article.slug);

    const deleteResponse = await request.delete(
      `/api/articles/${article.slug}/comments/${comment.id}`,
      {
        headers: { Authorization: `Token ${commenter.token}` },
      },
    );
    await expect(deleteResponse).toBeOK();

    const getResponse = await request.get(`/api/articles/${article.slug}/comments`);
    expect(getResponse.status()).toBe(200);
    const getJson = await getResponse.json();
    expect(getJson.comments).toHaveLength(0);
  });

  test('returns 204 after deleting the comment', async ({ request, user }) => {
    await allure.severity(allure.Severity.MINOR);
    const article = await createArticle(request, user.token);
    const commenter = await createUser(request);
    const comment = await createComment(request, commenter.token, article.slug);

    const deleteResponse = await request.delete(
      `/api/articles/${article.slug}/comments/${comment.id}`,
      {
        headers: { Authorization: `Token ${commenter.token}` },
      },
    );
    test.fail(true, 'BUG: returns 200 instead of 204');
    expect(deleteResponse.status()).toBe(204);
  });

  test('article owner cannot delete another user comment', async ({ request, user }) => {
    await allure.severity(allure.Severity.NORMAL);
    const article = await createArticle(request, user.token);
    const commenter = await createUser(request);
    const comment = await createComment(request, commenter.token, article.slug);

    const deleteResponse = await request.delete(
      `/api/articles/${article.slug}/comments/${comment.id}`,
      {
        headers: { Authorization: `Token ${user.token}` },
      },
    );
    expect(deleteResponse.status()).toBe(403);

    const getResponse = await request.get(`/api/articles/${article.slug}/comments`);
    expect(getResponse.status()).toBe(200);
    const getJson = await getResponse.json();
    expect(getJson.comments).toHaveLength(1);
  });

  test('guest cannot delete a comment', async ({ request, user }) => {
    await allure.severity(allure.Severity.NORMAL);
    const article = await createArticle(request, user.token);
    const commenter = await createUser(request);
    const comment = await createComment(request, commenter.token, article.slug);

    const deleteResponse = await request.delete(
      `/api/articles/${article.slug}/comments/${comment.id}`,
    );
    expect(deleteResponse.status()).toBe(401);

    const getResponse = await request.get(`/api/articles/${article.slug}/comments`);
    expect(getResponse.status()).toBe(200);
    const getJson = await getResponse.json();
    expect(getJson.comments).toHaveLength(1);
  });

  test('returns 404 for an unknown comment', async ({ request, user }) => {
    await allure.severity(allure.Severity.NORMAL);
    const article = await createArticle(request, user.token);
    const commenter = await createUser(request);
    await createComment(request, commenter.token, article.slug);
    const deletedComment = await createComment(request, commenter.token, article.slug);
    const deletedResponse = await request.delete(
      `/api/articles/${article.slug}/comments/${deletedComment.id}`,
      {
        headers: { Authorization: `Token ${commenter.token}` },
      },
    );
    await expect(deletedResponse).toBeOK();

    const deleteResponse = await request.delete(
      `/api/articles/${article.slug}/comments/${deletedComment.id}`,
      {
        headers: { Authorization: `Token ${commenter.token}` },
      },
    );
    expect(deleteResponse.status()).toBe(404);

    const getResponse = await request.get(`/api/articles/${article.slug}/comments`);
    expect(getResponse.status()).toBe(200);
    const getJson = await getResponse.json();
    expect(getJson.comments).toHaveLength(1);
  });

  test('returns 404 for a comment from another article', async ({ request, user }) => {
    await allure.severity(allure.Severity.NORMAL);
    const articleWithComment = await createArticle(request, user.token);
    const emptyArticle = await createArticle(request, user.token);
    const commenter = await createUser(request);
    const comment = await createComment(request, commenter.token, articleWithComment.slug);

    const deleteResponse = await request.delete(
      `/api/articles/${emptyArticle.slug}/comments/${comment.id}`,
      {
        headers: { Authorization: `Token ${commenter.token}` },
      },
    );
    test.fail(
      true,
      'BUG: deletes the comment via another article URL and returns 200 instead of 404',
    );
    expect(deleteResponse.status()).toBe(404);

    const getResponse = await request.get(`/api/articles/${articleWithComment.slug}/comments`);
    expect(getResponse.status()).toBe(200);
    const getJson = await getResponse.json();
    expect(getJson.comments).toHaveLength(1);
  });
});
