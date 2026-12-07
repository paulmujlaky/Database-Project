CREATE TABLE comparison (

    comparison_id INT AUTO_INCREMENT,
    name VARCHAR(60) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (comparison_id)

);

CREATE TABLE comparison_player (

    comparison_id INT,
    player_id INT,

    PRIMARY KEY (comparison_id, player_id),

    FOREIGN KEY (comparison_id) REFERENCES comparison (comparison_id),
    FOREIGN KEY (player_id) REFERENCES player (player_id)

);

-- Stands in for ON DELETE CASCADE, which would skip the audit triggers on comparison_player.
CREATE TRIGGER comparison_clear BEFORE DELETE ON comparison
    FOR EACH ROW
    DELETE FROM comparison_player WHERE comparison_id = OLD.comparison_id;
