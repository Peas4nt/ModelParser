/**
 * database/models/TgUser.js
 * Table: tg_users — stores Telegram users who interact with the bot.
 */
import { DataTypes } from 'sequelize';

export default (sequelize) => {
    const TgUser = sequelize.define(
        'TgUser',
        {
            id: {
                type:         DataTypes.UUID,
                defaultValue: DataTypes.UUIDV4,
                primaryKey:   true,
                allowNull:    false,
            },
            telegramId: {
                type:      DataTypes.BIGINT,
                allowNull: false,
                unique:    true,
                field:     'telegram_id',
                comment:   'Telegram numeric user ID',
            },
            username: {
                type:      DataTypes.STRING(255),
                allowNull: true,
                field:     'username',
                comment:   'Telegram @handle without the @',
            },
            firstName: {
                type:      DataTypes.STRING(255),
                allowNull: true,
                field:     'first_name',
            },
            lastName: {
                type:      DataTypes.STRING(255),
                allowNull: true,
                field:     'last_name',
            },
        },
        {
            tableName:   'tg_users',
            timestamps:  true,
            underscored: true,
        }
    );

    TgUser.associate = () => {};
    return TgUser;
};
