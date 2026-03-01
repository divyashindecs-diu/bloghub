# Blog Management System

A fully advanced, professional Blog Management System built with HTML, CSS, and Vanilla JavaScript (No frameworks).

📦 **Repository**: [divyashindey16-beep/bloghub](https://github.com/divyashindey16-beep/bloghub)

**Quick Description:**  
Vanilla HTML/CSS/JS app with user auth, role‑based access, CRUD blogs with images, likes/bookmarks, comments, search/filter, pagination and admin dashboard with charts. Responsive UI, dark mode, and Word‑doc style reader; stores data in LocalStorage for a self‑contained demo.

## Features

### 1. Authentication System
- **User Registration** - Create new accounts with validation
- **User Login** - Secure login with session management
- **Role-Based Access** - Admin and User roles
- **Session Management** - Persistent login using LocalStorage
- **Logout Functionality** - Secure logout

### 2. Role-Based Authorization
- **Admin Access** - Edit/delete any blog, access admin dashboard
- **User Access** - Edit/delete only their own blogs
- **Admin Dashboard** - Exclusive to admin users

### 3. Blog CRUD Operations
- **Create Blog** - Add new blogs with title, category, content, and image
- **Read Blog** - View full blog posts with statistics
- **Update Blog** - Edit existing blogs (restricted by role)
- **Delete Blog** - Remove blogs with confirmation (restricted by role)
- **Image Upload** - Convert images to Base64 for storage

### 4. Blog Features
- **Like System** - Like/unlike blogs (one like per user)
- **Bookmark System** - Save favorite blogs to read later
- **Comments** - Add and delete comments on blogs
- **Read Time Calculator** - Automatic read time estimation
- **Blog Statistics** - Display likes, comments, and bookmarks count

### 5. Search & Filter
- **Live Search** - Search blogs by title, content, category, or author
- **Search Highlighting** - Highlight matching text in results
- **Category Filter** - Filter blogs by category
- **Smart Sorting** - Sort by:
  - Newest first
  - Oldest first
  - Most liked
  - Alphabetical (A–Z)

### 6. Pagination
- **5 Blogs Per Page** - Responsive pagination
- **Navigation Controls** - Previous/Next buttons
- **Page Numbers** - Quick navigation to specific pages

### 7. Admin Dashboard
- **User Statistics** - Total users count
- **Blog Statistics** - Total blogs count
- **Comments Statistics** - Total comments count
- **Likes Statistics** - Total likes count
- **Top Blog** - Display most-liked blog
- **Category Distribution** - Visual chart using Chart.js
- **Recent Blogs Table** - Display latest 10 blogs with details

### 8. User Interface
- **Professional Design** - Modern, clean UI with proper spacing
- **Responsive Layout** - Works on desktop, tablet, and mobile
- **Dark/Light Mode** - Theme toggle with LocalStorage persistence
- **Smooth Animations** - CSS transitions and animations
- **Modal Popups** - Create/Edit/Delete operations
- **Sidebar Layout** - Easy navigation for filters and options

## Project Structure

```
blog-management-system/
│
├── index.html              # Main blog listing page
├── login.html              # Login page
├── register.html           # Registration page
├── dashboard.html          # Admin dashboard
│
├── css/
│   └── style.css           # All styles (4000+ lines)
│
├── js/
│   ├── auth.js             # Authentication logic
│   ├── blog.js             # Blog CRUD & features
│   ├── dashboard.js        # Dashboard functionality
│   ├── storage.js          # LocalStorage management
│   ├── reader.js           # Word‑doc style reader logic
│   ├── richEditor.js       # Blog editor toolbar
│   ├── imageEditor.js      # Gallery/image helpers
│   ├── interactions.js     # UI effects & animations
│   ├── utils.js            # Utility functions
│   └── crud.js             # Generic CRUD/logging helpers
│
└── assets/                 # Images and other assets (currently empty)
```

## Technical Stack

- **HTML5** – Semantic markup  
- **CSS3** – Responsive design with media queries  
- **Vanilla JavaScript (ES6+)** – No frameworks or dependencies (except Chart.js)  
- **LocalStorage API** – Data persistence  
- **Chart.js** – Interactive charts for dashboard  
- **UUID** – Unique ID generation for blogs and comments

## Default Test Credentials

### Admin Account
- Email: `admin@blog.com`  
- Password: `admin123`  
- Role: Admin

### User Account
- Email: `user@blog.com`  
- Password: `user123`  
- Role: User

## Data Structure

### User Object
```javascript
{
  id: "uuid",
  username: "john_doe",
  email: "john@email.com",
  password: "hashed_password",
  role: "admin" | "user"
}
```

### Blog Object
```javascript
{
  id: "uuid",
  title: "Blog Title",
  author: "Author Name",
  category: "Technology",
  content: "Full blog content...",
  image: "base64_image_data",
  likes: ["user_id_1", "user_id_2"],
  bookmarks: ["user_id_1"],
  comments: [
    {
      id: "uuid",
      user: "Commenter Name",
      text: "Comment text",
      createdAt: "2024-01-01T12:00:00Z"
    }
  ],
  createdAt: "2024-01-01T12:00:00Z"
}
```

## How to Use

### 1. Opening the Application
1. Open `index.html` in a web browser  
2. You’ll be redirected to login if not authenticated  
3. Or click register to create a new account

### 2. Creating a Blog
1. Login to your account  
2. Click **“+ Create Blog”** button  
3. Fill in title, category, select an image, and write content  
4. Click **“Save Blog”**

### 3. Interacting with Blogs
- **Like**: click heart icon or “Like” button  
- **Bookmark**: click bookmark icon  
- **Comment**: click “Read Blog”, then add comment  
- **Read**: click “Read Blog” button

### 4. Admin Dashboard
1. Login with admin account  
2. Click **“Dashboard”** in navbar  
3. View statistics, charts, and recent blogs  
4. Manage all blogs from the blog listing page

### 5. Search & Filter
1. Use search box on the side to search blogs  
2. Select category from category filter  
3. Choose sort option from sort dropdown  
4. Use pagination to navigate results

## Form Validation

All forms include validation for:
- Required fields (no empty submissions)
- Email format
- Password length (min 6 chars)
- Password confirmation match
- Username/email uniqueness
- Image upload requirement
- Blog content required

## Error Handling

- Input validation prevents invalid data
- Try‑catch blocks handle operations
- Image upload errors are caught
- Graceful error messages to users
- Session checks prevent unauthorized access

## Browser Compatibility

- Chrome/Edge (Latest)  
- Firefox (Latest)  
- Safari (Latest)  
- Mobile browsers (iOS Safari, Chrome Mobile)

## Security Considerations

> **Note:** This is a demo app. For production:
> - Implement server‑side auth & password hashing  
> - Use HTTPS/SSL, CSRF protection  
> - Hash passwords (bcrypt, argon2)  
> - Add proper server validations

Currently, passwords are stored in plain text in LocalStorage for demonstration.

## Performance Optimizations

- Debounced search (300 ms)  
- Efficient DOM updates  
- CSS transitions instead of JS animations  
- Image lazy loading support  
- Minimal dependencies (only Chart.js)

## Responsive Design Breakpoints

- **Large screens**: 1024 px+  
- **Tablets**: 768–1023 px  
- **Mobile**: < 768 px  
- **Small mobile**: < 480 px

## LocalStorage Keys

- `blog_users` – Array of user objects  
- `blog_blogs` – Array of blog objects  
- `blog_current_user` – Currently logged‑in user  
- `blog_theme` – Current theme preference

## Future Enhancement Ideas

1. Backend API integration  
2. User profile pages  
3. Follow/follower system  
4. Blog categories with subcategories  
5. Advanced analytics  
6. Email notifications  
7. Rich text editor for blogs  
8. Blog drafts/scheduling  
9. User ratings system  
10. Blog sharing on social media  
11. Search filters with date range  
12. Export blogs as PDF  
13. User preferences/settings page  
14. Notification system

## Troubleshooting

### Blogs not appearing?
- Make sure you’re logged in  
- Check browser console for errors  
- Clear LocalStorage and refresh

### Dark mode not working?
- Refresh the page  
- Ensure theme toggle appears in navbar

### Comments not saving?
- Ensure you’re logged in  
- Verify blog is loaded correctly  
- Comment text must not be empty

### Admin dashboard not accessible?
- Login as admin (admin@blog.com / admin123)  
- Confirm your user role is set to `admin`

## License

This project is free to use and modify for educational purposes.

## Support

For issues or questions, review the code comments – every JS file contains detailed explanations.

---

**Happy Blogging! 📝**
