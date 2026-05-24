'use strict';
/**
 * database/migrations/20260521120000-create-scrap-jobs.cjs
 * Added zip_file_name column to store the downloaded ZIP filename.
 */

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.createTable('sb_scrap_jobs', {
            id: {
                type:         Sequelize.DataTypes.UUID,
                defaultValue: Sequelize.DataTypes.UUIDV4,
                primaryKey:   true,
                allowNull:    false,
            },
            model_url: {
                type:      Sequelize.DataTypes.TEXT,
                allowNull: false,
            },
            status: {
                type:         Sequelize.DataTypes.ENUM('idle', 'done', 'error'),
                allowNull:    false,
                defaultValue: 'idle',
            },
            scrape_duration_ms: {
                type:      Sequelize.DataTypes.INTEGER,
                allowNull: true,
            },
            zip_file_size_bytes: {
                type:      Sequelize.DataTypes.BIGINT,
                allowNull: true,
            },
            zip_file_name: {
                type:      Sequelize.DataTypes.STRING(500),
                allowNull: true,
            },
            error_message: {
                type:      Sequelize.DataTypes.TEXT,
                allowNull: true,
            },
            created_at: {
                type:      Sequelize.DataTypes.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('NOW()'),
            },
            updated_at: {
                type:      Sequelize.DataTypes.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('NOW()'),
            },
        });

        await queryInterface.addIndex('sb_scrap_jobs', ['status'],     { name: 'idx_sb_scrap_jobs_status' });
        await queryInterface.addIndex('sb_scrap_jobs', ['created_at'], { name: 'idx_sb_scrap_jobs_created_at' });
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.removeIndex('sb_scrap_jobs', 'idx_sb_scrap_jobs_status');
        await queryInterface.removeIndex('sb_scrap_jobs', 'idx_sb_scrap_jobs_created_at');
        await queryInterface.dropTable('sb_scrap_jobs');
        await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_sb_scrap_jobs_status";');
    },
};
