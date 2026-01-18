const express = require('express');
const mongoose = require("mongoose");
const bodyParser = require('body-parser');
const cors = require("cors");
const { errors } = require('celebrate');
const { requestLogger, errorLogger } = require('./middleware/logger');

// get Port, file path, folderName and mongoURI
const { PORT = 4001,
    mongoURI = "mongodb+srv://minkascharff:m19023012@cluster0.qklji3k.mongodb.net/?appName=Cluster0" } = process.env;
const app = express();

mongoose.connect(mongoURI)
    .catch((err) => {
        console.log(err);
    });

require('dotenv').config();

// include these before other routes
app.options('*', cors());
app.use(cors());

app.use(bodyParser.json()); // parse application/json

app.use(requestLogger);     // enabling the request logger

app.use(require('./routes/users'));

app.use(errorLogger);   // enabling the error logger
app.use(errors());      // celebrate error handler

app.listen(PORT, function () {
    console.log(`App is running on port ${PORT}`);
});
