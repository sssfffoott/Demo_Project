import pymssql

def getConnection():
    return pymssql.connect(
        server="127.0.0.1",
        user="test",
        password="12345",
        database="ShoeStore",
        charset="CP1251",
    )

def query(sql, params=(), fetch=None):
    conn = getConnection()
    try:
        cur = conn.cursor(as_dict=True)
        cur.execute(sql, params)
        if fetch == "one":
            return cur.fetchone()
        if fetch == "all":
            return cur.fetchall()
        conn.commit()
        return cur.rowcount
    finally:
        conn.close()
