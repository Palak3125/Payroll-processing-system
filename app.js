const express = require('express');
const db = require('./db');

const app = express();
app.use(express.json());


app.post('/employee', (req, res) => {
  const { name, role, base_salary } = req.body;

  const query = `
    INSERT INTO employees (name, role, base_salary)
    VALUES (?, ?, ?)
  `;

  db.query(query, [name, role, base_salary], (err, result) => {
    if (err) return res.status(500).send(err);

    res.send({
      message: "Employee added successfully",
      emp_id: result.insertId
    });
  });
});


app.get('/employee/:id', (req, res) => {
  const empId = req.params.id;

  db.query(
    "SELECT * FROM employees WHERE emp_id = ?",
    [empId],
    (err, result) => {
      if (err) return res.status(500).send(err);

      if (result.length === 0) {
        return res.status(404).send({ message: "Employee not found" });
      }

      res.send(result[0]);
    }
  );
});



app.get('/salary/:emp_id', (req, res) => {
  const empId = req.params.emp_id;

  const query = `
    SELECT 
      e.base_salary,
      COALESCE(SUM(a.status = 'ABSENT'), 0) AS absent_days
    FROM employees e
    LEFT JOIN attendance a ON e.emp_id = a.emp_id
    WHERE e.emp_id = ?
    GROUP BY e.emp_id
  `;

  db.query(query, [empId], (err, result) => {
    if (err) {
      return res.status(500).send(err);
    }

    if (result.length === 0) {
      return res.status(404).send({ message: "Employee not found" });
    }

    let salary = result[0].base_salary;
    let absents = result[0].absent_days;

    if (absents > 2) {
      salary -= salary * 0.10;
    }

    res.send({
      emp_id: empId,
      absent_days: absents,
      net_salary: salary });
  });
});


app.post('/attendance', (req, res) => {
  const { emp_id, status, date } = req.body;

  const query = `
    INSERT INTO attendance (emp_id, status, date)
    VALUES (?, ?, ?)
  `;

  db.query(query, [emp_id, status, date], (err) => {
    if (err) return res.status(500).send(err);

    res.send({ message: "Attendance marked successfully" });
  });
});

app.listen(3000, () => {
  console.log("Server running on port 3000");
});
