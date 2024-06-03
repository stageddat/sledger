from mysql.connector.pooling import MySQLConnectionPool

dbconfig = {
    "host": "na04-sql.pebblehost.com",
    "user": "customer_586585_warns",
    "password": "a9dwy@8SOuAzy$$rm7hJ",
    "database": "customer_586585_warns",
}
pool = MySQLConnectionPool(pool_name="mypool", pool_size=5, **dbconfig)
print("Database connected")