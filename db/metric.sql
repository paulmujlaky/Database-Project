CREATE TABLE metric (

    metric_id INT AUTO_INCREMENT,
    name VARCHAR(50) NOT NULL,
    version INT NOT NULL,
    description VARCHAR(500) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (metric_id),
    UNIQUE (name, version),

    CHECK (version >= 1)

);

CREATE TABLE metric_component (

    metric_id INT,
    component VARCHAR(50),
    weight DECIMAL(5, 4) NOT NULL,

    PRIMARY KEY (metric_id, component),

    -- No ON DELETE CASCADE: cascaded deletes do not fire triggers, so they would bypass the audit log.
    FOREIGN KEY (metric_id) REFERENCES metric (metric_id),

    CHECK (weight BETWEEN -1 AND 1)

);

CREATE VIEW metric_current AS
    SELECT * FROM metric m
    WHERE version = (SELECT MAX(version) FROM metric WHERE name = m.name);
