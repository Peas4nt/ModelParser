'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.createTable('tg_users', {
            id: {
                type:         Sequelize.DataTypes.UUID,
                defaultValue: Sequelize.DataTypes.UUIDV4,
                primaryKey:   true,
                allowNull:    false,
            },
            telegram_id: {
                type:      Sequelize.DataTypes.BIGINT,
                allowNull: false,
                unique:    true,
            },
            username: {
                type:      Sequelize.DataTypes.STRING(255),
                allowNull: true,
            },
            first_name: {
                type:      Sequelize.DataTypes.STRING(255),
                allowNull: true,
            },
            last_name: {
                type:      Sequelize.DataTypes.STRING(255),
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

        await queryInterface.addIndex('tg_users', ['telegram_id'], {
            name:   'idx_tg_users_telegram_id',
            unique: true,
        });
    },

    async down(queryInterface) {
        await queryInterface.removeIndex('tg_users', 'idx_tg_users_telegram_id');
        await queryInterface.dropTable('tg_users');
    },
};
