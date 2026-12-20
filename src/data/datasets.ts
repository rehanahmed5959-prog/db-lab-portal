export type DatasetId = 'university' | 'store' | 'company' | 'bank'

export interface Dataset {
  id: DatasetId
  name: { en: string; ur: string }
  description: { en: string; ur: string }
  seed: string
  /** positions for the ER diagram (table name -> x, y) */
  layout: Record<string, { x: number; y: number }>
  width: number
  height: number
  samples: { label: string; sql: string }[]
}

const university = `
CREATE TABLE departments (
  dept_id     INT PRIMARY KEY,
  dept_name   VARCHAR(50) NOT NULL UNIQUE,
  building    VARCHAR(20),
  budget      NUMERIC(12,2) CHECK (budget >= 0)
);

CREATE TABLE instructors (
  instructor_id INT PRIMARY KEY,
  name          VARCHAR(50) NOT NULL,
  dept_id       INT REFERENCES departments(dept_id) ON DELETE SET NULL,
  salary        NUMERIC(10,2) CHECK (salary > 0),
  hire_date     DATE,
  email         VARCHAR(60) UNIQUE
);

CREATE TABLE students (
  student_id     INT PRIMARY KEY,
  first_name     VARCHAR(30) NOT NULL,
  last_name      VARCHAR(30) NOT NULL,
  gender         CHAR(1) CHECK (gender IN ('M','F')),
  city           VARCHAR(30),
  dept_id        INT REFERENCES departments(dept_id) ON DELETE SET NULL,
  cgpa           NUMERIC(3,2) CHECK (cgpa BETWEEN 0 AND 4),
  admission_year INT,
  email          VARCHAR(60) UNIQUE
);

CREATE TABLE courses (
  course_id     VARCHAR(10) PRIMARY KEY,
  title         VARCHAR(60) NOT NULL,
  credit_hours  INT NOT NULL CHECK (credit_hours BETWEEN 1 AND 4),
  dept_id       INT NOT NULL REFERENCES departments(dept_id) ON DELETE RESTRICT,
  instructor_id INT REFERENCES instructors(instructor_id) ON DELETE SET NULL
);

CREATE TABLE enrollments (
  enrollment_id INT PRIMARY KEY,
  student_id    INT NOT NULL REFERENCES students(student_id) ON DELETE CASCADE,
  course_id     VARCHAR(10) NOT NULL REFERENCES courses(course_id) ON DELETE CASCADE,
  semester      VARCHAR(15) NOT NULL,
  enroll_date   DATE,
  UNIQUE (student_id, course_id, semester)
);

CREATE TABLE marks (
  enrollment_id INT PRIMARY KEY REFERENCES enrollments(enrollment_id) ON DELETE CASCADE,
  mid_term      NUMERIC(4,1) CHECK (mid_term BETWEEN 0 AND 30),
  final_exam    NUMERIC(4,1) CHECK (final_exam BETWEEN 0 AND 50),
  sessional     NUMERIC(4,1) CHECK (sessional BETWEEN 0 AND 20),
  grade         VARCHAR(2)
);

INSERT INTO departments VALUES
 (1,'Computer Science','Block A',5000000),
 (2,'Electrical Engineering','Block B',4200000),
 (3,'Mathematics','Block C',1800000),
 (4,'Business Administration','Block D',3000000),
 (5,'Physics','Block C',1500000);

INSERT INTO instructors VALUES
 (1,'Dr. Ayesha Khan',1,250000,'2015-08-01','ayesha.khan@uni.edu.pk'),
 (2,'Dr. Bilal Ahmed',1,210000,'2018-01-15','bilal.ahmed@uni.edu.pk'),
 (3,'Prof. Sana Mirza',2,230000,'2012-09-01','sana.mirza@uni.edu.pk'),
 (4,'Mr. Usman Tariq',3,150000,'2020-02-10','usman.tariq@uni.edu.pk'),
 (5,'Ms. Hina Raza',4,175000,'2019-07-01','hina.raza@uni.edu.pk'),
 (6,'Dr. Kamran Ali',2,195000,'2016-03-20','kamran.ali@uni.edu.pk'),
 (7,'Mr. Faisal Qureshi',NULL,120000,'2023-01-05','faisal.q@uni.edu.pk'),
 (8,'Dr. Zara Hussain',5,205000,'2021-09-01',NULL);

INSERT INTO students VALUES
 (101,'Ali','Hassan','M','Karachi',1,3.45,2024,'ali.hassan@student.edu.pk'),
 (102,'Fatima','Noor','F','Lahore',1,3.80,2024,'fatima.noor@student.edu.pk'),
 (103,'Ahmed','Raza','M','Karachi',2,2.95,2023,'ahmed.raza@student.edu.pk'),
 (104,'Ayesha','Siddiqui','F','Islamabad',1,3.92,2023,NULL),
 (105,'Hamza','Sheikh','M','Hyderabad',3,2.40,2024,'hamza.sheikh@student.edu.pk'),
 (106,'Zainab','Abbas','F','Karachi',4,3.10,2025,'zainab.abbas@student.edu.pk'),
 (107,'Omar','Farooq','M','Lahore',2,3.25,2023,'omar.farooq@student.edu.pk'),
 (108,'Maryam','Iqbal','F','Peshawar',1,NULL,2025,'maryam.iqbal@student.edu.pk'),
 (109,'Bilal','Khan','M','Quetta',4,2.75,2024,NULL),
 (110,'Sara','Malik','F','Karachi',3,3.60,2024,'sara.malik@student.edu.pk'),
 (111,'Usman','Ghani','M','Islamabad',1,1.95,2023,'usman.ghani@student.edu.pk'),
 (112,'Hira','Javed','F','Lahore',2,3.55,2024,'hira.javed@student.edu.pk'),
 (113,'Danish','Ali','M','Karachi',NULL,NULL,2025,'danish.ali@student.edu.pk'),
 (114,'Mehwish','Khan','F','Hyderabad',4,3.05,2023,'mehwish.khan@student.edu.pk'),
 (115,'Saad','Rehman','M','Karachi',1,2.60,2024,'saad.rehman@student.edu.pk'),
 (116,'Amna','Tariq','F','Islamabad',3,3.75,2025,NULL),
 (117,'Kashif','Mehmood','M','Lahore',2,2.20,2023,'kashif.mehmood@student.edu.pk'),
 (118,'Nida','Hussain','F','Karachi',NULL,3.15,2024,'nida.hussain@student.edu.pk'),
 (119,'Rizwan','Shah','M','Peshawar',1,3.00,2024,'rizwan.shah@student.edu.pk'),
 (120,'Iqra','Aziz','F','Quetta',4,NULL,2025,'iqra.aziz@student.edu.pk');

INSERT INTO courses VALUES
 ('CS101','Introduction to Programming',4,1,1),
 ('CS201','Data Structures',3,1,2),
 ('CS301','Database Systems',3,1,1),
 ('CS302','Database Systems Lab',1,1,2),
 ('CS401','Artificial Intelligence',3,1,7),
 ('EE101','Circuit Analysis',3,2,3),
 ('EE201','Digital Logic Design',3,2,6),
 ('MT101','Calculus I',3,3,4),
 ('MT201','Linear Algebra',3,3,4),
 ('BA101','Principles of Management',3,4,5),
 ('BA201','Business Communication',2,4,NULL);

INSERT INTO enrollments VALUES
 (1,101,'CS101','Fall 2025','2025-09-01'),(2,101,'CS201','Spring 2026','2026-02-02'),
 (3,101,'CS301','Fall 2026','2026-09-01'),(4,101,'CS302','Fall 2026','2026-09-01'),
 (5,102,'CS101','Fall 2025','2025-09-01'),(6,102,'CS201','Spring 2026','2026-02-02'),
 (7,102,'CS301','Fall 2026','2026-09-02'),(8,102,'MT101','Fall 2025','2025-09-03'),
 (9,103,'EE101','Fall 2025','2025-09-02'),(10,103,'EE201','Spring 2026','2026-02-03'),
 (11,103,'MT101','Fall 2025','2025-09-02'),(12,104,'CS101','Fall 2025','2025-09-01'),
 (13,104,'CS301','Fall 2026','2026-09-01'),(14,104,'CS302','Fall 2026','2026-09-01'),
 (15,104,'MT201','Spring 2026','2026-02-04'),(16,105,'MT101','Fall 2025','2025-09-04'),
 (17,105,'MT201','Spring 2026','2026-02-04'),(18,106,'BA101','Fall 2025','2025-09-05'),
 (19,106,'BA201','Spring 2026','2026-02-05'),(20,107,'EE101','Fall 2025','2025-09-02'),
 (21,107,'EE201','Spring 2026','2026-02-03'),(22,107,'CS101','Fall 2025','2025-09-02'),
 (23,108,'CS101','Fall 2026','2026-09-03'),(24,109,'BA101','Fall 2025','2025-09-05'),
 (25,109,'BA201','Spring 2026','2026-02-06'),(26,110,'MT101','Fall 2025','2025-09-03'),
 (27,110,'MT201','Spring 2026','2026-02-04'),(28,110,'CS101','Fall 2025','2025-09-03'),
 (29,111,'CS101','Fall 2025','2025-09-01'),(30,111,'CS201','Spring 2026','2026-02-02'),
 (31,112,'EE101','Fall 2025','2025-09-02'),(32,112,'EE201','Spring 2026','2026-02-03'),
 (33,114,'BA101','Fall 2025','2025-09-05'),(34,114,'MT101','Fall 2025','2025-09-04'),
 (35,115,'CS101','Fall 2025','2025-09-01'),(36,115,'CS301','Fall 2026','2026-09-02'),
 (37,116,'MT101','Fall 2026','2026-09-04'),(38,117,'EE101','Fall 2025','2025-09-02'),
 (39,118,'BA101','Fall 2025','2025-09-05'),(40,119,'CS201','Spring 2026','2026-02-02'),
 (41,119,'CS301','Fall 2026','2026-09-02'),(42,111,'CS301','Fall 2026','2026-09-03');

INSERT INTO marks VALUES
 (1,24,38,17,'B+'),(2,22,35,16,'B'),(3,25,NULL,18,NULL),(4,27,NULL,19,NULL),
 (5,28,45,19,'A'),(6,27,44,18,'A'),(7,26,NULL,18,NULL),(8,25,41,17,'A-'),
 (9,18,30,14,'C+'),(10,20,33,15,'B-'),(11,15,25,12,'C-'),(12,29,47,20,'A'),
 (13,28,NULL,19,NULL),(14,29,NULL,20,NULL),(15,27,45,19,'A'),(16,12,20,10,'D'),
 (17,14,NULL,11,'F'),(18,21,36,16,'B'),(19,23,38,17,'B+'),(20,19,34,15,'B-'),
 (21,22,37,16,'B'),(22,20,31,15,'C+'),(24,17,28,13,'C'),(25,18,30,14,'C+'),
 (26,26,43,18,'A-'),(27,25,42,18,'A-'),(28,24,40,17,'B+'),(29,10,18,9,'F'),
 (30,13,22,10,'D'),(31,25,41,18,'A-'),(32,24,40,17,'B+'),(33,20,33,15,'B-'),
 (34,22,35,16,'B'),(35,18,29,14,'C'),(36,21,NULL,15,NULL),(38,15,24,12,'C-'),
 (39,21,34,16,'B'),(40,19,32,15,'B-'),(41,23,NULL,17,NULL);
`

const store = `
CREATE TABLE categories (
  category_id INT PRIMARY KEY,
  name        VARCHAR(40) NOT NULL UNIQUE,
  description VARCHAR(100)
);

CREATE TABLE suppliers (
  supplier_id INT PRIMARY KEY,
  name        VARCHAR(50) NOT NULL,
  city        VARCHAR(30),
  phone       VARCHAR(20)
);

CREATE TABLE products (
  product_id  INT PRIMARY KEY,
  name        VARCHAR(60) NOT NULL,
  category_id INT REFERENCES categories(category_id) ON DELETE SET NULL,
  supplier_id INT NOT NULL REFERENCES suppliers(supplier_id) ON DELETE RESTRICT,
  cost        NUMERIC(10,2) NOT NULL CHECK (cost > 0),
  price       NUMERIC(10,2) NOT NULL CHECK (price > 0),
  stock       INT NOT NULL DEFAULT 0 CHECK (stock >= 0)
);

CREATE TABLE customers (
  customer_id INT PRIMARY KEY,
  name        VARCHAR(50) NOT NULL,
  city        VARCHAR(30),
  phone       VARCHAR(20),
  joined_on   DATE
);

CREATE TABLE orders (
  order_id    INT PRIMARY KEY,
  customer_id INT NOT NULL REFERENCES customers(customer_id) ON DELETE CASCADE,
  order_date  DATE NOT NULL,
  status      VARCHAR(12) NOT NULL DEFAULT 'Pending'
              CHECK (status IN ('Pending','Delivered','Cancelled'))
);

CREATE TABLE order_items (
  order_id    INT REFERENCES orders(order_id) ON DELETE CASCADE,
  product_id  INT REFERENCES products(product_id),
  quantity    INT NOT NULL CHECK (quantity > 0),
  unit_price  NUMERIC(10,2) NOT NULL,
  PRIMARY KEY (order_id, product_id)
);

CREATE TABLE sales_log (
  sale_id    INT PRIMARY KEY,
  product_id INT NOT NULL REFERENCES products(product_id),
  sale_date  DATE NOT NULL,
  quantity   INT NOT NULL,
  amount     NUMERIC(10,2) NOT NULL
);

INSERT INTO categories VALUES
 (1,'Personal Care','Soaps, toothpaste and hygiene'),
 (2,'Beverages','Tea, water and soft drinks'),
 (3,'Snacks','Chips and biscuits'),
 (4,'Household','Cleaning products'),
 (5,'Stationery','Notebooks and pens');

INSERT INTO suppliers VALUES
 (1,'Karachi Traders','Karachi','021-1111111'),
 (2,'Lahore Wholesale','Lahore','042-2222222'),
 (3,'Imported Goods Co.','Karachi','021-3333333'),
 (4,'Pak Distributors','Islamabad','051-4444444'),
 (5,'Quetta Supply House','Quetta',NULL);

INSERT INTO products VALUES
 (1,'Colgate Toothpaste (Local)',1,1,120,150,80),
 (2,'Colgate Toothpaste (Imported)',1,3,260,320,25),
 (3,'Lux Soap',1,2,70,95,200),
 (4,'Tapal Danedar Tea 500g',2,1,450,520,60),
 (5,'Nestle Mineral Water 1.5L',2,4,60,80,300),
 (6,'Coca-Cola 1.5L',2,2,130,170,150),
 (7,'Lays Masala',3,2,40,50,400),
 (8,'Peek Freans Sooper',3,1,35,45,350),
 (9,'Surf Excel 1kg',4,4,380,450,70),
 (10,'Harpic 500ml',4,3,280,340,0),
 (11,'Dettol Handwash',1,3,210,260,40),
 (12,'Shan Biryani Masala',NULL,1,90,115,120);

INSERT INTO customers VALUES
 (1,'Imran Ali','Karachi','0300-1234567','2025-01-10'),
 (2,'Saba Qamar','Lahore','0321-7654321','2025-03-22'),
 (3,'Junaid Akhtar','Karachi',NULL,'2025-06-05'),
 (4,'Rabia Anwar','Islamabad','0333-1112223','2025-08-19'),
 (5,'Tariq Jamil','Peshawar','0345-9998887','2026-01-30'),
 (6,'Noor Fatima','Karachi','0312-5556667','2026-04-12'),
 (7,'Asad Umar','Lahore',NULL,'2026-09-01');

INSERT INTO orders VALUES
 (1,1,'2026-10-01','Delivered'),(2,2,'2026-10-03','Delivered'),(3,1,'2026-10-10','Delivered'),
 (4,3,'2026-10-12','Cancelled'),(5,4,'2026-10-15','Delivered'),(6,2,'2026-11-02','Pending'),
 (7,5,'2026-11-05','Delivered'),(8,1,'2026-11-20','Pending'),(9,3,'2026-12-01','Delivered');

INSERT INTO order_items VALUES
 (1,1,2,150),(1,4,1,520),(1,7,5,50),
 (2,2,1,320),(2,6,2,170),
 (3,3,4,95),(3,8,10,45),
 (4,5,12,80),
 (5,9,1,450),(5,1,1,150),(5,6,3,170),
 (6,7,10,50),(6,8,6,45),
 (7,4,2,520),(7,12,3,115),
 (8,2,1,320),(8,9,1,450),
 (9,1,3,150),(9,5,6,80),(9,7,4,50);

INSERT INTO sales_log
SELECT g,
       1 + (g % 12),
       DATE '2025-01-01' + (g % 700),
       1 + ((g * 7) % 10),
       (1 + ((g * 7) % 10)) * (40 + (g % 12) * 30)
FROM generate_series(1, 20000) AS g;
`

const company = `
CREATE TABLE employees (
  emp_id     INT PRIMARY KEY,
  name       VARCHAR(40) NOT NULL,
  job_title  VARCHAR(40) NOT NULL,
  manager_id INT REFERENCES employees(emp_id) ON DELETE SET NULL,
  department VARCHAR(30) NOT NULL,
  salary     NUMERIC(10,2) NOT NULL CHECK (salary > 0),
  commission NUMERIC(10,2),
  hire_date  DATE NOT NULL
);

CREATE TABLE projects (
  project_id  INT PRIMARY KEY,
  name        VARCHAR(40) NOT NULL UNIQUE,
  lead_emp_id INT REFERENCES employees(emp_id) ON DELETE SET NULL,
  budget      NUMERIC(12,2),
  start_date  DATE
);

CREATE TABLE works_on (
  emp_id     INT REFERENCES employees(emp_id) ON DELETE CASCADE,
  project_id INT REFERENCES projects(project_id) ON DELETE CASCADE,
  hours      INT NOT NULL CHECK (hours > 0),
  PRIMARY KEY (emp_id, project_id)
);

-- Instructor's super/sub-type example (originally Oracle syntax), translated to PostgreSQL
CREATE TABLE empmain (
  empno         NUMERIC(3) PRIMARY KEY,
  ename         VARCHAR(30),
  date_of_birth DATE
);
CREATE TABLE empmechanic (
  empno         NUMERIC(3) PRIMARY KEY REFERENCES empmain(empno),
  qualification VARCHAR(25),
  experience    NUMERIC(2)
);
CREATE TABLE emppilot (
  empno            NUMERIC(3) PRIMARY KEY REFERENCES empmain(empno),
  license          VARCHAR(25),
  license_validity DATE
);

INSERT INTO employees VALUES
 (1,'Shahid Afridi','CEO',NULL,'Management',900000,NULL,'2010-01-01'),
 (2,'Misbah Ul Haq','CTO',1,'Technology',600000,NULL,'2012-03-15'),
 (3,'Wasim Akram','CFO',1,'Finance',580000,NULL,'2011-07-01'),
 (4,'Babar Azam','Engineering Manager',2,'Technology',400000,NULL,'2016-05-10'),
 (5,'Shaheen Shah','Senior Developer',4,'Technology',280000,20000,'2018-09-01'),
 (6,'Mohammad Rizwan','Developer',4,'Technology',200000,NULL,'2020-01-20'),
 (7,'Fakhar Zaman','Developer',4,'Technology',190000,15000,'2021-06-01'),
 (8,'Sana Mir','Accountant',3,'Finance',150000,NULL,'2019-04-11'),
 (9,'Bismah Maroof','Financial Analyst',3,'Finance',170000,10000,'2020-08-25'),
 (10,'Nida Dar','HR Manager',1,'Human Resources',250000,NULL,'2015-02-02'),
 (11,'Javeria Khan','HR Officer',10,'Human Resources',120000,NULL,'2022-03-01'),
 (12,'Imad Wasim','Intern',5,'Technology',50000,NULL,'2026-06-01');

INSERT INTO projects VALUES
 (1,'Student Portal',4,1500000,'2026-01-10'),
 (2,'Payroll System',3,800000,'2026-03-01'),
 (3,'Mobile App',5,1200000,'2026-05-15'),
 (4,'Data Warehouse',NULL,2000000,'2026-11-01');

INSERT INTO works_on VALUES
 (4,1,10),(5,1,30),(6,1,35),(12,1,20),
 (7,3,40),(5,3,10),(6,3,5),
 (8,2,25),(9,2,30),(3,2,5);

INSERT INTO empmain VALUES
 (101,'SALEEM','1978-01-01'),(102,'NAEEM','1978-01-01'),
 (103,'WASEEM','1978-01-01'),(104,'KALEEM','1978-01-01');
INSERT INTO empmechanic (empno, qualification, experience) VALUES
 (101,'DIPLOMA',3),(102,'DIPLOMA',4),(103,'DAE',6);
INSERT INTO emppilot VALUES
 (101,'PAKISTAN CAA','2015-12-31'),(102,'UAE CAA','2016-12-31');
`

const bank = `
CREATE TABLE accounts (
  account_id INT PRIMARY KEY,
  holder     VARCHAR(40) NOT NULL,
  branch     VARCHAR(30) NOT NULL,
  balance    NUMERIC(12,2) NOT NULL CHECK (balance >= 0),
  opened_on  DATE NOT NULL
);

CREATE TABLE transactions_log (
  log_id     INT PRIMARY KEY,
  account_id INT NOT NULL REFERENCES accounts(account_id) ON DELETE CASCADE,
  txn_type   VARCHAR(12) NOT NULL CHECK (txn_type IN ('DEPOSIT','WITHDRAW','TRANSFER_IN','TRANSFER_OUT')),
  amount     NUMERIC(12,2) NOT NULL CHECK (amount > 0),
  txn_time   TIMESTAMP NOT NULL
);

INSERT INTO accounts VALUES
 (1,'Jack','Karachi Main',1000,'2024-01-15'),
 (2,'Jill','Karachi Main',1000,'2024-02-20'),
 (3,'Ali Raza','Lahore Gulberg',25000,'2023-06-01'),
 (4,'Sana Khan','Islamabad F-7',5000,'2025-03-10'),
 (5,'Hamid Mir','Karachi Main',300,'2026-07-07');

INSERT INTO transactions_log VALUES
 (1,1,'DEPOSIT',1000,'2026-12-01 10:00:00'),
 (2,2,'DEPOSIT',1000,'2026-12-01 10:05:00'),
 (3,3,'DEPOSIT',25000,'2026-12-02 09:30:00'),
 (4,4,'DEPOSIT',5000,'2026-12-03 11:15:00'),
 (5,5,'DEPOSIT',300,'2026-12-04 16:45:00');
`

export const DATASETS: Record<DatasetId, Dataset> = {
  university: {
    id: 'university',
    name: { en: 'University', ur: 'University' },
    description: {
      en: 'Departments, instructors, students, courses, enrollments and marks. Contains deliberate NULLs and unmatched rows (a department with no students, a course nobody took, students with no enrollment) so JOIN, aggregate and NOT IN exercises are meaningful.',
      ur: 'Departments, instructors, students, courses, enrollments aur marks. Is mein jaan boojh kar NULL values aur unmatched rows rakhi gayi hain (aisa department jis ka koi student nahi, aisa course jo kisi ne nahi liya, aise students jin ki koi enrollment nahi) taake JOIN, aggregate aur NOT IN ki practice asal lage.',
    },
    seed: university,
    width: 980,
    height: 560,
    layout: {
      departments: { x: 380, y: 20 },
      instructors: { x: 20, y: 20 },
      students: { x: 740, y: 20 },
      courses: { x: 200, y: 300 },
      enrollments: { x: 560, y: 300 },
      marks: { x: 800, y: 330 },
    },
    samples: [
      { label: 'All students', sql: 'SELECT * FROM students;' },
      { label: 'Students with department name', sql: 'SELECT s.first_name, s.last_name, d.dept_name\nFROM students s\nJOIN departments d ON s.dept_id = d.dept_id;' },
      { label: 'Students per city', sql: 'SELECT city, COUNT(*) AS total\nFROM students\nGROUP BY city\nORDER BY total DESC;' },
      { label: 'Course enrolment counts', sql: 'SELECT c.course_id, c.title, COUNT(e.enrollment_id) AS enrolled\nFROM courses c\nLEFT JOIN enrollments e ON e.course_id = c.course_id\nGROUP BY c.course_id, c.title\nORDER BY enrolled DESC;' },
      { label: 'Total marks per enrolment', sql: 'SELECT e.student_id, e.course_id,\n       m.mid_term + COALESCE(m.final_exam, 0) + m.sessional AS total\nFROM enrollments e\nJOIN marks m ON m.enrollment_id = e.enrollment_id\nORDER BY total DESC\nLIMIT 10;' },
    ],
  },
  store: {
    id: 'store',
    name: { en: 'Super Store', ur: 'Super Store' },
    description: {
      en: "Based on the instructor's Super Store Inventory Control case: categories, suppliers, products, customers, orders and order items — ideal for 3- and 4-table joins. Also includes sales_log (20,000 generated rows) for practising indexes and EXPLAIN.",
      ur: 'Instructor ke Super Store Inventory Control case par mabni: categories, suppliers, products, customers, orders aur order items — 3 aur 4 tables ke JOIN ke liye behtareen. Is mein sales_log (20,000 rows) bhi hai jo indexes aur EXPLAIN ki practice ke liye hai.',
    },
    seed: store,
    width: 980,
    height: 560,
    layout: {
      categories: { x: 20, y: 20 },
      suppliers: { x: 20, y: 300 },
      products: { x: 290, y: 120 },
      order_items: { x: 560, y: 120 },
      orders: { x: 780, y: 300 },
      customers: { x: 780, y: 20 },
      sales_log: { x: 330, y: 390 },
    },
    samples: [
      { label: 'Products with category and supplier', sql: 'SELECT p.name, c.name AS category, s.name AS supplier\nFROM products p\nLEFT JOIN categories c ON c.category_id = p.category_id\nJOIN suppliers s ON s.supplier_id = p.supplier_id;' },
      { label: 'Order totals', sql: 'SELECT o.order_id, cu.name, SUM(oi.quantity * oi.unit_price) AS order_total\nFROM orders o\nJOIN customers cu ON cu.customer_id = o.customer_id\nJOIN order_items oi ON oi.order_id = o.order_id\nGROUP BY o.order_id, cu.name\nORDER BY o.order_id;' },
      { label: 'EXPLAIN a lookup on sales_log', sql: 'EXPLAIN SELECT * FROM sales_log WHERE sale_date = DATE \'2025-03-01\';' },
    ],
  },
  company: {
    id: 'company',
    name: { en: 'Company (HR)', ur: 'Company (HR)' },
    description: {
      en: "Employees with a manager_id that points back to the same table (perfect for SELF JOIN), projects and works_on. Also contains the instructor's EMPMAIN / EMPMECHANIC / EMPPILOT super/sub-type example translated from Oracle to PostgreSQL.",
      ur: 'Employees jin ka manager_id usi table ko point karta hai (SELF JOIN ke liye perfect), projects aur works_on. Is mein instructor ki EMPMAIN / EMPMECHANIC / EMPPILOT wali super/sub-type example bhi hai jo Oracle se PostgreSQL mein convert ki gayi hai.',
    },
    seed: company,
    width: 980,
    height: 560,
    layout: {
      employees: { x: 20, y: 20 },
      projects: { x: 300, y: 20 },
      works_on: { x: 300, y: 260 },
      empmain: { x: 600, y: 20 },
      empmechanic: { x: 600, y: 230 },
      emppilot: { x: 790, y: 230 },
    },
    samples: [
      { label: 'Employee with manager name (SELF JOIN)', sql: 'SELECT e.name AS employee, m.name AS manager\nFROM employees e\nLEFT JOIN employees m ON e.manager_id = m.emp_id;' },
      { label: "Instructor's EMPMAIN example (PostgreSQL)", sql: '-- Oracle original used (+) for outer joins.\n-- PostgreSQL uses LEFT JOIN instead:\nSELECT *\nFROM empmain em\nLEFT JOIN empmechanic ec ON em.empno = ec.empno\nLEFT JOIN emppilot ep ON em.empno = ep.empno;' },
    ],
  },
  bank: {
    id: 'bank',
    name: { en: 'Bank (Transactions)', ur: 'Bank (Transactions)' },
    description: {
      en: "Accounts (balance can never go negative — CHECK constraint) and a transaction log. Jack and Jill start with Rs 1000 each, like the lost-update example in the instructor's Transaction Management slides.",
      ur: 'Accounts (balance kabhi negative nahi ho sakta — CHECK constraint) aur transaction log. Jack aur Jill dono ke paas shuru mein Rs 1000 hain, bilkul instructor ki Transaction Management slides wali lost-update example ki tarah.',
    },
    seed: bank,
    width: 700,
    height: 320,
    layout: {
      accounts: { x: 20, y: 20 },
      transactions_log: { x: 360, y: 20 },
    },
    samples: [
      { label: 'All accounts', sql: 'SELECT * FROM accounts ORDER BY account_id;' },
      { label: 'Transfer Rs 200 from Jack to Jill (transaction)', sql: "BEGIN;\nUPDATE accounts SET balance = balance - 200 WHERE holder = 'Jack';\nUPDATE accounts SET balance = balance + 200 WHERE holder = 'Jill';\nCOMMIT;\nSELECT holder, balance FROM accounts WHERE holder IN ('Jack','Jill');" },
    ],
  },
}

export const DATASET_IDS = Object.keys(DATASETS) as DatasetId[]
