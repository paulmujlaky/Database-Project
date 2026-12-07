#!/usr/bin/env bash
# Rebuilds the baseball database from data/clean. Set MYSQL_USER, or MYSQL_PWD to skip the password prompt.
set -euo pipefail
cd "$(dirname "$0")"

for file in $(grep -o 'data/clean/[a-z0-9_]*\.csv' db/load.sql); do

	if [ ! -f "$file" ]; then

		echo "Missing $file (see Build the data)" >&2
		exit 1

	fi

done

options=(-u "${MYSQL_USER:-root}" -t --local-infile=1)

if [ -z "${MYSQL_PWD+set}" ]; then

	options+=(-p)

fi

# MySQL 9.4+ leaves client commands (source) off by default; concatenate instead.
cat db/setup.sql \
	db/tables.sql \
	db/event_types.sql \
	db/metric.sql \
	db/comparison.sql \
	db/audit.sql \
	db/views.sql \
	db/salary_views.sql \
	db/stat_calculations.sql \
	db/war_value.sql \
	db/load.sql \
	| mysql "${options[@]}"
