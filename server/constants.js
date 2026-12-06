const EXPENSE_CATEGORIES = ['Food', 'Rent', 'Transport', 'Shopping', 'Bills', 'Entertainment', 'Health', 'Education', 'Other'];
const INCOME_CATEGORIES = ['Salary', 'Freelance', 'Business', 'Investment', 'Gift', 'Other'];
const validCategory = (type, c) => (type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).includes(c);
module.exports = { EXPENSE_CATEGORIES, INCOME_CATEGORIES, validCategory };
