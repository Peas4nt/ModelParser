/**
 * database/models/TgJobRequest.js
 * Table: tg_job_requests — links a Telegram user to a scrape job in sb_scrap_jobs.
 */
import { DataTypes } from 'sequelize';

export default (sequelize) => {
    const TgJobRequest = sequelize.define(
        'TgJobRequest',
        {
            id: {
                type:         DataTypes.UUID,
                defaultValue: DataTypes.UUIDV4,
                primaryKey:   true,
                allowNull:    false,
            },
            telegramUserId: {
                type:      DataTypes.BIGINT,
                allowNull: false,
                field:     'telegram_user_id',
                comment:   'Telegram numeric user ID (denormalized for fast lookup)',
            },
            jobId: {
                type:      DataTypes.UUID,
                allowNull: false,
                field:     'job_id',
                comment:   'References sb_scrap_jobs.id in business logic schema',
            },
            modelUrl: {
                type:      DataTypes.TEXT,
                allowNull: false,
                field:     'model_url',
                comment:   'Stored for display back to user',
            },
            notified: {
                type:         DataTypes.BOOLEAN,
                allowNull:    false,
                defaultValue: false,
                comment:      'True once user has been notified of result',
            },
        },
        {
            tableName:   'tg_job_requests',
            timestamps:  true,
            underscored: true,
        }
    );

    TgJobRequest.associate = () => {};
    return TgJobRequest;
};
