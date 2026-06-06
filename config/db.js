const mysql = require("mysql2");

const connection = mysql.createConnection({

    host: "localhost",
    user: "root",
    password: "",
    database: "insurance_new"

});

connection.connect((err) => {

    if(err){

        console.log("Database Error");

    }

    else{

        console.log("MySQL Connected");

    }

});

module.exports = connection;