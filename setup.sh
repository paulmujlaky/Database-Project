#!/usr/bin/env bash
# MySQL 9.4+ leaves client commands (source) off by default; concatenate instead.
{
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
    db/load.sql
} | mysql -u root -p -t --local-infile=1
