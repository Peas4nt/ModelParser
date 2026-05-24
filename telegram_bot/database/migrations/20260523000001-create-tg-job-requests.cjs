'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.createTable('tg_job_requests', {
            id: {
                type:         Sequelize.DataTypes.UUID,
                defaultValue: Sequelize.DataTypes.UUIDV4,
                primaryKey:   true,
                allowNull:    false,
            },
            telegram_user_id: {
                type:      Sequelize.DataTypes.BIGINT,
                allowNull: false,
            },
            job_id: {
                type:      Sequelize.DataTypes.UUID,
                allowNull: false,
            },
            model_url: {
                type:      Sequelize.DataTypes.TEXT,
                allowNull: false,
            },
            notified: {
                type:         Sequelize.DataTypes.BOOLEAN,
                allowNull:    false,
                defaultValue: false,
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

        await queryInterface.addIndex('tg_job_requests', ['telegram_user_id'], {
            name: 'idx_tg_job_requests_user',
        });
        await queryInterface.addIndex('tg_job_requests', ['job_id'], {
            name: 'idx_tg_job_requests_job',
        });
        await queryInterface.addIndex('tg_job_requests', ['notified'], {
            name: 'idx_tg_job_requests_notified',
        });
    },

    async down(queryInterface) {
        await queryInterface.removeIndex('tg_job_requests', 'idx_tg_job_requests_user');
        await queryInterface.removeIndex('tg_job_requests', 'idx_tg_job_requests_job');
        await queryInterface.removeIndex('tg_job_requests', 'idx_tg_job_requests_notified');
        await queryInterface.dropTable('tg_job_requests');
    },
};
