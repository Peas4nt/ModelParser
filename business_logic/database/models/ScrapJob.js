/**
 * database/models/ScrapJob.js
 *
 * Sequelize Model — ES6 module version.
 * Table: sb_scrap_jobs  (prefix: sb_)
 */

import { DataTypes } from 'sequelize';

/**
 * @param {import('sequelize').Sequelize} sequelize
 */
export default (sequelize) => {
    const ScrapJob = sequelize.define(
        'ScrapJob',
        {
            id: {
                type:         DataTypes.UUID,
                defaultValue: DataTypes.UUIDV4,
                primaryKey:   true,
                allowNull:    false,
            },
            modelUrl: {
                type:      DataTypes.TEXT,
                allowNull: false,
                field:     'model_url',
            },
            status: {
                type:         DataTypes.ENUM('idle', 'done', 'error'),
                allowNull:    false,
                defaultValue: 'idle',
            },
            scrapeDurationMs: {
                type:      DataTypes.INTEGER,
                allowNull: true,
                field:     'scrape_duration_ms',
            },
            zipFileSizeBytes: {
                type:      DataTypes.BIGINT,
                allowNull: true,
                field:     'zip_file_size_bytes',
            },
            zipFileName: {
                type:      DataTypes.STRING(500),
                allowNull: true,
                field:     'zip_file_name',
            },
            errorMessage: {
                type:      DataTypes.TEXT,
                allowNull: true,
                field:     'error_message',
            },
        },
        {
            tableName:   'sb_scrap_jobs',
            timestamps:  true,
            underscored: true,
        }
    );

    ScrapJob.associate = () => {};

    return ScrapJob;
};
