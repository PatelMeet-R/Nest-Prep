import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateDestinationDto } from './dto/create-destination.dto';
import { UpdateDestinationDto } from './dto/update-destination.dto';

@Injectable()
export class DestinationsService {
  constructor(private prisma: PrismaService) {}
  async create(userId: number, createDestinationDto: CreateDestinationDto) {
    return this.prisma.destination.create({
      data: {
        ...createDestinationDto,
        travelDate: new Date(createDestinationDto.travelDate).toISOString(),
        userId,
      },
    });
  }
  async findAll(userId: number) {
    return this.prisma.destination.findMany({
      where: { userId },
    });
  }
  async findByDestinationId(userId: number, id: number) {
    const destination = await this.prisma.destination.findFirst({
      where: { id, userId },
    });
    if (!destination) {
      throw new NotFoundException(`Destination not found with id ${id}`);
    }
    return destination;
  }
  async removeDestination(userId: number, id: number) {
    await this.findByDestinationId(userId, id);
    return this.prisma.destination.delete({ where: { id } });
  }
  async updateDestination(
    userId: number,
    id: number,
    updateDestinationDto: UpdateDestinationDto,
  ) {
    await this.findByDestinationId(userId, id);
    return this.prisma.destination.update({
      where: { id },
      data: updateDestinationDto,
    });
  }
}
