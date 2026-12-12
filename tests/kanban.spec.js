const { test, expect } = require('@playwright/test');

test.describe('Канбан-доска', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
  });

  test('1. Страница отображает три колонки', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Канбан-доска' })).toBeVisible();
    await expect(page.getByTestId('column-todo')).toBeVisible();
    await expect(page.getByTestId('column-in-progress')).toBeVisible();
    await expect(page.getByTestId('column-done')).toBeVisible();
  });

  test('2. Пустая доска: счётчики 0, пустые состояния видны', async ({ page }) => {
    await expect(page.getByTestId('empty-todo')).toBeVisible();
    await expect(page.getByTestId('empty-in-progress')).toBeVisible();
    await expect(page.getByTestId('empty-done')).toBeVisible();
    await expect(page.getByTestId('count-todo')).toHaveText('0');
    await expect(page.getByTestId('count-in-progress')).toHaveText('0');
    await expect(page.getByTestId('count-done')).toHaveText('0');
    await expect(page.getByTestId('card')).toHaveCount(0);
  });

  test('3. Создание карточки с заголовком, описанием и приоритетом', async ({ page }) => {
    await page.getByTestId('add-card-btn').click();
    await expect(page.getByTestId('card-dialog')).toBeVisible();
    await page.getByTestId('card-title-input').fill('Написать тесты');
    await page.getByTestId('card-description-input').fill('E2E');
    await page.getByTestId('card-priority-input').selectOption('high');
    await page.getByTestId('save-btn').click();
    await expect(page.getByTestId('card-dialog')).not.toBeVisible();
    
    const cards = page.getByTestId('cards-todo').getByTestId('card');
    await expect(cards).toHaveCount(1);
    await expect(cards.getByTestId('card-title')).toHaveText('Написать тесты');
    await expect(cards.getByTestId('card-description')).toHaveText('E2E');
    await expect(cards.getByTestId('card-priority')).toHaveText('Высокий');
    await expect(page.getByTestId('count-todo')).toHaveText('1');
  });

  test('4. Валидация: пустой заголовок не создаёт карточку', async ({ page }) => {
    await page.getByTestId('add-card-btn').click();
    await page.getByTestId('card-title-input').fill('   ');
    await page.getByTestId('save-btn').click();
    await expect(page.getByTestId('card-error')).toBeVisible();
    await expect(page.getByTestId('card-error')).toHaveText('Заголовок обязателен');
    await expect(page.getByTestId('card')).toHaveCount(0);
    await expect(page.getByTestId('card-dialog')).toBeVisible();
  });

  test('5. Отмена не создаёт карточку', async ({ page }) => {
    await page.getByTestId('add-card-btn').click();
    await page.getByTestId('card-title-input').fill('Черновик');
    await page.getByTestId('cancel-btn').click();
    await expect(page.getByTestId('card-dialog')).not.toBeVisible();
    await expect(page.getByTestId('card')).toHaveCount(0);
    await page.getByTestId('add-card-btn').click();
    await expect(page.getByTestId('card-title-input')).toHaveValue('');
  });

  test('6. Редактирование карточки', async ({ page }) => {
    await page.getByTestId('add-card-btn').click();
    await page.getByTestId('card-title-input').fill('Старый заголовок');
    await page.getByTestId('card-priority-input').selectOption('low');
    await page.getByTestId('save-btn').click();

    const card = page.getByTestId('cards-todo').getByTestId('card').first();
    await card.getByTestId('edit-card').click();
    await expect(page.getByTestId('card-title-input')).toHaveValue('Старый заголовок');
    await page.getByTestId('card-title-input').fill('Новый заголовок');
    await page.getByTestId('card-priority-input').selectOption('high');
    await page.getByTestId('save-btn').click();

    await expect(card.getByTestId('card-title')).toHaveText('Новый заголовок');
    await expect(card.getByTestId('card-priority')).toHaveText('Высокий');
    await expect(page.getByTestId('cards-todo').getByTestId('card')).toHaveCount(1);
  });

  test('7. Удаление карточки', async ({ page }) => {
    await page.getByTestId('add-card-btn').click();
    await page.getByTestId('card-title-input').fill('Первая');
    await page.getByTestId('save-btn').click();
    await page.getByTestId('add-card-btn').click();
    await page.getByTestId('card-title-input').fill('Вторая');
    await page.getByTestId('save-btn').click();

    await page.getByTestId('cards-todo').getByTestId('card').first().getByTestId('delete-card').click();
    await expect(page.getByTestId('cards-todo').getByTestId('card')).toHaveCount(1);
    await expect(page.getByTestId('cards-todo').getByTestId('card').getByTestId('card-title')).toHaveText('Вторая');
  });

  test('8. Кнопка "Очистить всё"', async ({ page }) => {
    await page.getByTestId('add-card-btn').click();
    await page.getByTestId('card-title-input').fill('Задача 1');
    await page.getByTestId('save-btn').click();
    await page.getByTestId('add-card-btn').click();
    await page.getByTestId('card-title-input').fill('Задача 2');
    await page.getByTestId('save-btn').click();

    await page.getByTestId('cards-todo').getByTestId('card').first().getByTestId('move-next').click();
    await page.getByTestId('clear-all').click();

    await expect(page.getByTestId('card')).toHaveCount(0);
    await expect(page.getByTestId('count-todo')).toHaveText('0');
    await expect(page.getByTestId('empty-todo')).toBeVisible();
  });

  test('9. Кнопка "→" двигает карточку вперёд', async ({ page }) => {
    await page.getByTestId('add-card-btn').click();
    await page.getByTestId('card-title-input').fill('Задача');
    await page.getByTestId('save-btn').click();
    await page.getByTestId('cards-todo').getByTestId('card').first().getByTestId('move-next').click();
    await expect(page.getByTestId('cards-in-progress').getByTestId('card')).toHaveCount(1);
    await expect(page.getByTestId('count-in-progress')).toHaveText('1');
  });

   test('10. Кнопка "←" двигает карточку назад', async ({ page }) => {
    await page.getByTestId('add-card-btn').click();
    await page.getByTestId('card-title-input').fill('Задача');
    await page.getByTestId('save-btn').click();

    await page.getByTestId('cards-todo').getByTestId('card').first().getByTestId('move-next').click();
    
    await page.getByTestId('cards-in-progress').getByTestId('card').first().getByTestId('move-next').click();
    
    await page.getByTestId('cards-done').getByTestId('card').first().getByTestId('move-prev').click();

    await expect(page.getByTestId('cards-in-progress').getByTestId('card')).toHaveCount(1);
    await expect(page.getByTestId('count-in-progress')).toHaveText('1');
    await expect(page.getByTestId('count-done')).toHaveText('0');
  });

  test('11. На границах колонок кнопки перемещения скрыты', async ({ page }) => {
    await page.getByTestId('add-card-btn').click();
    await page.getByTestId('card-title-input').fill('Задача');
    await page.getByTestId('save-btn').click();
    const todoCard = page.getByTestId('cards-todo').getByTestId('card').first();
    await expect(todoCard.getByTestId('move-prev')).toHaveCount(0);
    await expect(todoCard.getByTestId('move-next')).toBeVisible();
  });

  test('12. Поиск по заголовку и описанию', async ({ page }) => {
    await page.getByTestId('add-card-btn').click();
    await page.getByTestId('card-title-input').fill('Купить хлеб');
    await page.getByTestId('card-description-input').fill('Продукты');
    await page.getByTestId('save-btn').click();

    await page.getByTestId('add-card-btn').click();
    await page.getByTestId('card-title-input').fill('Написать отчёт');
    await page.getByTestId('card-description-input').fill('Для работы');
    await page.getByTestId('save-btn').click();

    await page.getByTestId('search').fill('хлеб');
    await expect(page.getByTestId('card')).toHaveCount(1);
    await page.getByTestId('search').fill('работы');
    await expect(page.getByTestId('card')).toHaveCount(1);
  });

  test('13. Фильтр по приоритету', async ({ page }) => {
    await page.getByTestId('add-card-btn').click();
    await page.getByTestId('card-title-input').fill('Задача 1');
    await page.getByTestId('card-priority-input').selectOption('high');
    await page.getByTestId('save-btn').click();

    await page.getByTestId('add-card-btn').click();
    await page.getByTestId('card-title-input').fill('Задача 2');
    await page.getByTestId('card-priority-input').selectOption('low');
    await page.getByTestId('save-btn').click();

    await page.getByTestId('filter-priority').selectOption('high');
    await expect(page.getByTestId('cards-todo').getByTestId('card')).toHaveCount(1);
  });
});