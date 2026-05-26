import { faker } from '@faker-js/faker';
import { AddUserRequest } from '../../api/models/user.model';

export class UserFactory {
  static createRandomUser() {
    return {
      firstName: faker.person.firstName(),
      lastName: faker.person.lastName(),
      email: faker.internet.email(),
      phoneNumber: faker.phone.number(),
      password: '123123123',
      nationalId: faker.string.numeric(14)
    };
  }

  static createRandomCustomerId() {
    return faker.string.uuid();
  }

  static createOperatorPayload(): AddUserRequest {
    const uniqueId = faker.string.numeric(5);
    return {
      userVm: {
        name: `user${uniqueId}`,
        username: `user${uniqueId}`,
        email: null,
        phoneNumber: `012${faker.string.numeric(8)}`,
        password: "123123123",
        subStatusId: 2,
        status: 2,
        userType: "2",
        groupId: undefined,
        nationalId: faker.string.numeric(14)
      },
      vehicleVm: {
        plateNumber: "",
        motorNumber: "",
        chassisNumber: ""
      }
    };
  }
}
