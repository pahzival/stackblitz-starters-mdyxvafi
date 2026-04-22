const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// SAMPLE DATA
let users = [
    { id: 1, username: 'admin', password: 'admin123', role: 'admin' },
    { id: 2, username: 'val', password: '1234', role: 'user' }
];

let books = [
    { id: 1, title: 'The Great Gatsby', author: 'F. Scott Fitzgerald', available: true },
    { id: 2, title: '1984', author: 'George Orwell', available: true },
    { id: 3, title: 'To Kill a Mockingbird', author: 'Harper Lee', available: true }
];

// Track who borrowed what
let borrowRecords = [];

// SIMPLE SESSION
let currentUser = null;

// HOME ROUTE (fix Cannot GET /)
app.get('/', (req, res) => {
    res.send('Library API is running!');
});

// LOGIN
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;

    const user = users.find(
        u => u.username === username && u.password === password
    );

    if (!user) {
        return res.status(400).json({ message: 'Invalid credentials' });
    }

    currentUser = user;

    res.json({
        message: 'Login successful',
        user: { username: user.username, role: user.role }
    });
});

// AUTH MIDDLEWARE
const authenticate = (req, res, next) => {
    if (!currentUser) {
        return res.status(403).json({ message: 'Please login first' });
    }
    req.user = currentUser;
    next();
};

// GET ALL BOOKS
app.get('/api/books', authenticate, (req, res) => {
    res.json(books);
});

// ADMIN: ADD BOOK
app.post('/api/books', authenticate, (req, res) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ message: 'Admin only' });
    }

    const { title, author } = req.body;

    const newBook = {
        id: books.length + 1,
        title,
        author,
        available: true
    };

    books.push(newBook);

    res.status(201).json({
        message: 'Book added successfully',
        book: newBook
    });
});

// ADMIN: UPDATE BOOK
app.put('/api/books/:id', authenticate, (req, res) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ message: 'Admin only' });
    }

    const { id } = req.params;
    const { title, author, available } = req.body;

    const book = books.find(b => b.id === parseInt(id));

    if (!book) {
        return res.status(404).json({ message: 'Book not found' });
    }

    book.title = title || book.title;
    book.author = author || book.author;
    if (available !== undefined) {
        book.available = available;
    }

    res.json({
        message: 'Book updated successfully',
        book
    });
});

// ADMIN: DELETE BOOK
app.delete('/api/books/:id', authenticate, (req, res) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ message: 'Admin only' });
    }

    const { id } = req.params;

    const index = books.findIndex(b => b.id === parseInt(id));

    if (index === -1) {
        return res.status(404).json({ message: 'Book not found' });
    }

    books.splice(index, 1);

    res.json({ message: 'Book deleted successfully' });
});

// USER: BORROW BOOK
app.post('/api/borrow/:id', authenticate, (req, res) => {
    const { id } = req.params;

    const book = books.find(b => b.id === parseInt(id));

    if (!book) {
        return res.status(404).json({ message: 'Book not found' });
    }

    if (!book.available) {
        return res.status(400).json({ message: 'Book already borrowed' });
    }

    book.available = false;

    borrowRecords.push({
        userId: req.user.id,
        bookId: book.id,
        date: new Date()
    });

    res.json({
        message: 'Book borrowed successfully',
        book
    });
});

// USER: RETURN BOOK
app.post('/api/return/:id', authenticate, (req, res) => {
    const { id } = req.params;

    const book = books.find(b => b.id === parseInt(id));

    if (!book) {
        return res.status(404).json({ message: 'Book not found' });
    }

    if (book.available) {
        return res.status(400).json({ message: 'Book is not borrowed' });
    }

    book.available = true;

    res.json({
        message: 'Book returned successfully',
        book
    });
});

// ADMIN: VIEW BORROW RECORDS
app.get('/api/records', authenticate, (req, res) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ message: 'Admin only' });
    }

    res.json(borrowRecords);
});

// LOGOUT
app.post('/api/logout', (req, res) => {
    currentUser = null;
    res.json({ message: 'Logged out successfully' });
});

app.listen(port, () => {
    console.log(`Server running on http://localhost:${port}`);
});