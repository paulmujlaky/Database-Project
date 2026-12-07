CREATE TABLE audit_log (

    audit_id INT AUTO_INCREMENT,
    table_name VARCHAR(64) NOT NULL,
    action VARCHAR(6) NOT NULL,
    row_key VARCHAR(64) NOT NULL,
    old_value VARCHAR(600),
    new_value VARCHAR(600),
    changed_by VARCHAR(100) NOT NULL,
    changed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (audit_id),

    CHECK (action IN ('INSERT', 'UPDATE', 'DELETE'))

);

CREATE TRIGGER metric_insert AFTER INSERT ON metric
    FOR EACH ROW
    INSERT INTO audit_log (table_name, action, row_key, new_value, changed_by)
        VALUES ('metric', 'INSERT', NEW.metric_id, CONCAT(NEW.name, ' v', NEW.version, ': ', NEW.description), USER());

CREATE TRIGGER metric_update AFTER UPDATE ON metric
    FOR EACH ROW
    INSERT INTO audit_log (table_name, action, row_key, old_value, new_value, changed_by)
        VALUES ('metric', 'UPDATE', NEW.metric_id, CONCAT(OLD.name, ' v', OLD.version, ': ', OLD.description), CONCAT(NEW.name, ' v', NEW.version, ': ', NEW.description), USER());

CREATE TRIGGER metric_delete AFTER DELETE ON metric
    FOR EACH ROW
    INSERT INTO audit_log (table_name, action, row_key, old_value, changed_by)
        VALUES ('metric', 'DELETE', OLD.metric_id, CONCAT(OLD.name, ' v', OLD.version, ': ', OLD.description), USER());

CREATE TRIGGER metric_component_insert AFTER INSERT ON metric_component
    FOR EACH ROW
    INSERT INTO audit_log (table_name, action, row_key, new_value, changed_by)
        VALUES ('metric_component', 'INSERT', CONCAT(NEW.metric_id, ' ', NEW.component), NEW.weight, USER());

CREATE TRIGGER metric_component_update AFTER UPDATE ON metric_component
    FOR EACH ROW
    INSERT INTO audit_log (table_name, action, row_key, old_value, new_value, changed_by)
        VALUES ('metric_component', 'UPDATE', CONCAT(NEW.metric_id, ' ', NEW.component), OLD.weight, NEW.weight, USER());

CREATE TRIGGER metric_component_delete AFTER DELETE ON metric_component
    FOR EACH ROW
    INSERT INTO audit_log (table_name, action, row_key, old_value, changed_by)
        VALUES ('metric_component', 'DELETE', CONCAT(OLD.metric_id, ' ', OLD.component), OLD.weight, USER());

CREATE TRIGGER comparison_insert AFTER INSERT ON comparison
    FOR EACH ROW
    INSERT INTO audit_log (table_name, action, row_key, new_value, changed_by)
        VALUES ('comparison', 'INSERT', NEW.comparison_id, NEW.name, USER());

CREATE TRIGGER comparison_update AFTER UPDATE ON comparison
    FOR EACH ROW
    INSERT INTO audit_log (table_name, action, row_key, old_value, new_value, changed_by)
        VALUES ('comparison', 'UPDATE', NEW.comparison_id, OLD.name, NEW.name, USER());

CREATE TRIGGER comparison_delete AFTER DELETE ON comparison
    FOR EACH ROW
    INSERT INTO audit_log (table_name, action, row_key, old_value, changed_by)
        VALUES ('comparison', 'DELETE', OLD.comparison_id, OLD.name, USER());

CREATE TRIGGER comparison_player_insert AFTER INSERT ON comparison_player
    FOR EACH ROW
    INSERT INTO audit_log (table_name, action, row_key, new_value, changed_by)
        VALUES ('comparison_player', 'INSERT', CONCAT(NEW.comparison_id, ' ', NEW.player_id), NEW.player_id, USER());

CREATE TRIGGER comparison_player_update AFTER UPDATE ON comparison_player
    FOR EACH ROW
    INSERT INTO audit_log (table_name, action, row_key, old_value, new_value, changed_by)
        VALUES ('comparison_player', 'UPDATE', CONCAT(NEW.comparison_id, ' ', NEW.player_id), CONCAT(OLD.comparison_id, ' ', OLD.player_id), CONCAT(NEW.comparison_id, ' ', NEW.player_id), USER());

CREATE TRIGGER comparison_player_delete AFTER DELETE ON comparison_player
    FOR EACH ROW
    INSERT INTO audit_log (table_name, action, row_key, old_value, changed_by)
        VALUES ('comparison_player', 'DELETE', CONCAT(OLD.comparison_id, ' ', OLD.player_id), OLD.player_id, USER());
